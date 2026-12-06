'use client'

import { useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { useLearnSession } from './LearnSession'

type Props = { html: string; page: string; className: string; editable: boolean; items: 'entry' | 'kicker' | null }

type Open = { block: HTMLElement; saved: string; field: HTMLElement; bar: HTMLElement }

const API = '/api/learn-suggestions'

async function send(url: string, method: 'POST' | 'PATCH', body: unknown): Promise<string | null> {
  try {
    const response = await fetch(url, {
      method,
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    if (response.ok) return null
    const data = (await response.json().catch(() => null)) as { errors?: { message?: string }[] } | null
    return data?.errors?.[0]?.message ?? 'That didn’t save. Try again.'
  } catch {
    return 'That didn’t save. Check your connection and try again.'
  }
}

// A handbook page. Signed-in staff can click any paragraph, heading, list item
// or table cell to rewrite it in place. On the Style Guide and Kickers pages
// they can also add and remove entries and kickers, and drag kickers into a
// new order. Every change is filed as a suggestion; editors in chief also get
// Approve / Reject on suggestions. The page's HTML comes from the server and React leaves its
// insides alone, so the editing field is built with plain DOM calls.
export default function LearnDoc({ html, page, className, editable, items }: Props) {
  const { user } = useLearnSession()
  const router = useRouter()
  const root = useRef<HTMLElement>(null)
  const open = useRef<Open | null>(null)

  const active = editable && Boolean(user)
  const canReview = Boolean(user?.canReview)

  useEffect(() => {
    const article = root.current
    if (!article) return

    const close = () => {
      const current = open.current
      if (!current) return
      current.block.innerHTML = current.saved
      current.block.removeAttribute('data-open')
      open.current = null
    }

    const fail = (bar: HTMLElement, message: string) => {
      let note = bar.querySelector<HTMLElement>('[role="alert"]')
      if (!note) {
        note = document.createElement('span')
        note.setAttribute('role', 'alert')
        bar.append(note)
      }
      note.textContent = message
    }

    const submit = async () => {
      const current = open.current
      if (!current) return
      const { block, field, bar } = current
      if (field.innerHTML.trim() === (field.dataset.start ?? '')) {
        close()
        return
      }
      bar.querySelectorAll('button').forEach((button) => (button.disabled = true))
      const error = await send(API, 'POST', {
        page,
        block: Number(block.dataset.b),
        baseHash: block.dataset.h,
        html: field.innerHTML,
        status,
      })
      if (error) {
        bar.querySelectorAll('button').forEach((button) => (button.disabled = false))
        fail(bar, error)
        return
      }
      close()
      router.refresh()
    }

    const status = canReview ? 'approved' : 'pending'

    // File an add, remove or move. `bar` is where a failure is reported.
    const change = async (bar: HTMLElement, body: Record<string, unknown>) => {
      bar.querySelectorAll('button').forEach((button) => (button.disabled = true))
      const error = await send(API, 'POST', { page, status, ...body })
      if (error) {
        bar.querySelectorAll('button').forEach((button) => (button.disabled = false))
        fail(bar, error)
        return
      }
      close()
      router.refresh()
    }

    const KICKER = 'ul[id^="l-"] > li[id]:not(.ls-add)'
    // The kicker before or after this one in its list, skipping anything that isn't one.
    const neighbour = (item: Element, step: 'previousElementSibling' | 'nextElementSibling'): HTMLElement | null => {
      for (let node = item[step]; node; node = node[step]) {
        if (node.matches(KICKER)) return node as HTMLElement
      }
      return null
    }

    const tool = (label: string, run: (bar: HTMLElement) => void, bar: HTMLElement, enabled = true) => {
      const button = document.createElement('button')
      button.type = 'button'
      button.textContent = label
      button.disabled = !enabled
      button.addEventListener('click', () => run(bar))
      bar.append(button)
      return button
    }

    const start = (block: HTMLElement) => {
      close()
      const saved = block.innerHTML
      const text = block.querySelector(':scope > .ls-old')?.innerHTML ?? saved

      const field = document.createElement('span')
      field.className = 'le-field'
      field.contentEditable = 'true'
      field.spellcheck = true
      field.setAttribute('role', 'textbox')
      field.setAttribute('aria-label', 'Edit text')
      field.innerHTML = text
      field.dataset.start = field.innerHTML.trim()

      const bar = document.createElement('span')
      bar.className = 'le-bar'
      const save = document.createElement('button')
      save.type = 'button'
      save.textContent = canReview ? 'Save' : 'Suggest'
      save.addEventListener('click', submit)
      const cancel = document.createElement('button')
      cancel.type = 'button'
      cancel.textContent = 'Cancel'
      cancel.addEventListener('click', close)
      bar.append(save, cancel)

      // An entry's heading or a kicker's name also carries the item's own controls.
      const item = block.dataset.item
      if (item) {
        const row = block.dataset.kind === 'kicker' ? block.closest<HTMLElement>('li[id]') : null
        if (row) {
          const above = neighbour(row, 'previousElementSibling')
          const below = neighbour(row, 'nextElementSibling')
          tool('Move up', (at) => void change(at, { kind: 'move', anchor: item, target: `before:${above?.id}` }), bar, Boolean(above))
          tool(
            'Move down',
            (at) => {
              const after = below && neighbour(below, 'nextElementSibling')
              const target = after ? `before:${after.id}` : `end:${row.parentElement?.id}`
              void change(at, { kind: 'move', anchor: item, target })
            },
            bar,
            Boolean(below),
          )
        }
        tool('Remove', (at) => void change(at, { kind: 'remove', anchor: item }), bar).dataset.danger = ''
      }

      field.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') {
          event.preventDefault()
          close()
        } else if (event.key === 'Enter') {
          // One block is one paragraph: Enter saves instead of breaking the line.
          event.preventDefault()
          if (event.metaKey || event.ctrlKey || !event.shiftKey) void submit()
        }
      })
      // Paste as plain text so formatting from elsewhere doesn't come along.
      field.addEventListener('paste', (event) => {
        event.preventDefault()
        const pasted = event.clipboardData?.getData('text/plain').replace(/\s+/g, ' ') ?? ''
        const selection = window.getSelection()
        if (!selection || selection.rangeCount === 0) return
        const range = selection.getRangeAt(0)
        range.deleteContents()
        range.insertNode(document.createTextNode(pasted))
        range.collapse(false)
      })

      block.replaceChildren(field, bar)
      block.setAttribute('data-open', '')
      open.current = { block, saved, field, bar }

      field.focus()
      const selection = window.getSelection()
      selection?.selectAllChildren(field)
      selection?.collapseToEnd()
    }

    const review = async (button: HTMLElement) => {
      const id = button.closest<HTMLElement>('[data-s]')?.dataset.s
      const status = button.dataset.act
      if (!id || !status) return
      const meta = button.parentElement
      meta?.querySelectorAll('button').forEach((item) => (item.disabled = true))
      const error = await send(`${API}/${encodeURIComponent(id)}`, 'PATCH', { status })
      if (error) {
        meta?.querySelectorAll('button').forEach((item) => (item.disabled = false))
        if (meta) fail(meta, error)
        return
      }
      router.refresh()
    }

    // --- Adding an entry or a kicker ---

    const made: HTMLElement[] = []

    const addForm = (holder: HTMLElement, list: string | null) => {
      close()
      const opener = holder.firstElementChild as HTMLElement
      const name = document.createElement('input')
      name.type = 'text'
      name.maxLength = 120
      name.placeholder = items === 'kicker' ? 'Kicker' : 'Entry'
      name.setAttribute('aria-label', name.placeholder)
      const body = document.createElement(items === 'kicker' ? 'input' : 'textarea')
      body.placeholder = items === 'kicker' ? 'Note' : 'Text'
      body.setAttribute('aria-label', body.placeholder)
      if (body instanceof HTMLTextAreaElement) body.rows = 3

      const bar = document.createElement('span')
      bar.className = 'le-bar'
      const shut = () => holder.replaceChildren(opener)
      const add = () => void change(bar, { kind: 'add', anchor: list ?? '', term: name.value, html: body.value })
      tool(canReview ? 'Add' : 'Suggest', add, bar)
      tool('Cancel', shut, bar)

      const onKey = (event: Event) => {
        const key = event as KeyboardEvent
        if (key.key === 'Escape') {
          key.preventDefault()
          shut()
        } else if (key.key === 'Enter' && (key.target === name || body instanceof HTMLInputElement || key.metaKey || key.ctrlKey)) {
          key.preventDefault()
          add()
        }
      }
      name.addEventListener('keydown', onKey)
      body.addEventListener('keydown', onKey)

      holder.replaceChildren(name, body, bar)
      name.focus()
    }

    const adder = (tag: 'li' | 'div', label: string, list: string | null) => {
      const holder = document.createElement(tag)
      holder.className = 'le-new'
      const opener = document.createElement('button')
      opener.type = 'button'
      opener.textContent = label
      opener.addEventListener('click', () => addForm(holder, list))
      holder.append(opener)
      made.push(holder)
      return holder
    }

    if (active && items === 'entry') article.prepend(adder('div', 'Add entry', null))
    if (active && items === 'kicker') {
      article.querySelectorAll<HTMLElement>('ul[id^="l-"]').forEach((list) => list.append(adder('li', 'Add kicker', list.id)))
    }

    // --- Dragging a kicker to a new place ---

    const kickers = active && items === 'kicker' ? [...article.querySelectorAll<HTMLElement>(KICKER)] : []
    kickers.forEach((kicker) => (kicker.draggable = true))
    let dragged: HTMLElement | null = null
    let over: HTMLElement | null = null

    const unmark = () => {
      over?.removeAttribute('data-drop')
      over = null
    }

    // Where a drop at this point would put the kicker.
    const dropAt = (event: DragEvent): { mark: HTMLElement; side: 'before' | 'after'; target: string } | null => {
      const from = event.target as HTMLElement
      const list = from.closest<HTMLElement>('ul[id^="l-"]')
      if (!list || !dragged) return null
      const row = from.closest<HTMLElement>(KICKER)
      if (!row || row.parentElement !== list) {
        const last = [...list.querySelectorAll<HTMLElement>(`:scope > li[id]:not(.ls-add)`)].pop()
        return last && last !== dragged ? { mark: last, side: 'after', target: `end:${list.id}` } : null
      }
      if (row === dragged) return null
      const box = row.getBoundingClientRect()
      if (event.clientY < box.top + box.height / 2) return { mark: row, side: 'before', target: `before:${row.id}` }
      const next = neighbour(row, 'nextElementSibling')
      if (next === dragged) return null
      return { mark: row, side: 'after', target: next ? `before:${next.id}` : `end:${list.id}` }
    }

    const onDragStart = (event: DragEvent) => {
      const row = event.target
      if (!(row instanceof HTMLElement) || !row.matches(KICKER) || open.current) return
      dragged = row
      row.setAttribute('data-dragging', '')
      event.dataTransfer?.setData('text/plain', row.id)
      if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move'
    }
    const onDragOver = (event: DragEvent) => {
      const drop = dropAt(event)
      unmark()
      if (!drop) return
      event.preventDefault()
      over = drop.mark
      over.setAttribute('data-drop', drop.side)
    }
    const onDrop = (event: DragEvent) => {
      const drop = dropAt(event)
      const row = dragged
      unmark()
      if (!drop || !row) return
      event.preventDefault()
      void send(API, 'POST', { page, status, kind: 'move', anchor: row.id, target: drop.target }).then(() => router.refresh())
    }
    const onDragEnd = () => {
      dragged?.removeAttribute('data-dragging')
      dragged = null
      unmark()
    }

    const onClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement
      const action = target.closest<HTMLElement>('button[data-act]')
      if (action) {
        void review(action)
        return
      }
      if (!active) return
      if (target.closest('a, button, input, textarea, .le-field, .le-bar, .le-new, .ls, .ls-rm, .ls-add')) return
      // Leave a text selection (copying) alone.
      if (window.getSelection()?.toString()) return
      const block = target.closest<HTMLElement>('[data-b]')
      if (block && article.contains(block)) start(block)
    }

    article.addEventListener('click', onClick)
    article.addEventListener('dragstart', onDragStart)
    article.addEventListener('dragover', onDragOver)
    article.addEventListener('drop', onDrop)
    article.addEventListener('dragend', onDragEnd)
    return () => {
      article.removeEventListener('click', onClick)
      article.removeEventListener('dragstart', onDragStart)
      article.removeEventListener('dragover', onDragOver)
      article.removeEventListener('drop', onDrop)
      article.removeEventListener('dragend', onDragEnd)
      made.forEach((holder) => holder.remove())
      kickers.forEach((kicker) => kicker.removeAttribute('draggable'))
      onDragEnd()
      close()
    }
  }, [active, canReview, html, items, page, router])

  return (
    <article
      ref={root}
      className={className}
      data-edit={active ? '' : undefined}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}
