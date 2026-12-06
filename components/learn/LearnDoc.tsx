'use client'

import { useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { useLearnSession } from './LearnSession'

type Props = { html: string; page: string; className: string; editable: boolean }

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

// A handbook page. Signed-in staff in edit mode can click any paragraph,
// heading, list item or table cell to rewrite it in place; the rewrite is
// filed as a suggestion. Editors in chief also get Approve / Reject on
// suggestions. The page's HTML comes from the server and React leaves its
// insides alone, so the editing field is built with plain DOM calls.
export default function LearnDoc({ html, page, className, editable }: Props) {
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
        status: canReview ? 'approved' : 'pending',
      })
      if (error) {
        bar.querySelectorAll('button').forEach((button) => (button.disabled = false))
        fail(bar, error)
        return
      }
      close()
      router.refresh()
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

    const onClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement
      const action = target.closest<HTMLElement>('button[data-act]')
      if (action) {
        void review(action)
        return
      }
      if (!active) return
      if (target.closest('a, button, .le-field, .le-bar, .ls')) return
      // Leave a text selection (copying) alone.
      if (window.getSelection()?.toString()) return
      const block = target.closest<HTMLElement>('[data-b]')
      if (block && article.contains(block)) start(block)
    }

    article.addEventListener('click', onClick)
    return () => {
      article.removeEventListener('click', onClick)
      close()
    }
  }, [active, canReview, html, page, router])

  return (
    <article
      ref={root}
      className={className}
      data-edit={active ? '' : undefined}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}
