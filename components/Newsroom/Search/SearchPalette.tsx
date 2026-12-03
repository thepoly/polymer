'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { rankPlaces, SEARCH_MIN_CHARS, type SearchGroup, type SearchItem, type SearchPlace, type SearchResponse } from '@/lib/newsroomSearch'
import { Icon } from '../Icon'
import { StatusIcon } from '../StatusIcon'
import { OPEN_SEARCH_EVENT, useSearchKeyHint } from './openSearch'

const DEBOUNCE_MS = 120
/** Places shown under a query (all of them with no query). */
const PLACES_WITH_QUERY = 5

/** True when typing goes into a field, so "/" types a slash there. */
function isTyping(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false
  return target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)
}

/**
 * The newsroom search: one box for jumping to any page in the sidebar and
 * finding articles, live blogs, people, photos, submissions and short links
 * (lib/newsroomSearch.ts, app/api/newsroom/search).
 *
 * Opens with Ctrl+K / ⌘K anywhere (except inside the article editor's text,
 * where Lexical may use the key), "/" when not typing in a field, the
 * sidebar's Search row, or the landing page's search box (openSearch()).
 * Arrows move, Enter opens, Escape closes. Results are links, so Ctrl-click
 * and middle-click open a new tab.
 *
 * Rendered into <body>: the sidebar is `inert` while closed, which would
 * otherwise disable the palette too.
 */
export function SearchPalette({ places }: { places: SearchPlace[] }) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [remote, setRemote] = useState<{ query: string; groups: SearchGroup[] } | null>(null)
  const [failed, setFailed] = useState(false)
  const [active, setActive] = useState(0)
  const router = useRouter()
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const returnFocus = useRef<HTMLElement | null>(null)
  const listId = useId()
  const mod = useSearchKeyHint().startsWith('⌘') ? '⌘' : 'Ctrl'

  const show = useCallback(() => {
    returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    setOpen(true)
  }, [])

  const close = useCallback(() => {
    setOpen(false)
    setQuery('')
    setActive(0)
    returnFocus.current?.focus?.()
  }, [])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && !event.altKey && event.key.toLowerCase() === 'k') {
        if (event.target instanceof HTMLElement && event.target.isContentEditable) return
        event.preventDefault()
        if (open) close()
        else show()
      } else if (event.key === '/' && !open && !event.metaKey && !event.ctrlKey && !event.altKey && !isTyping(event.target)) {
        event.preventDefault()
        show()
      }
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener(OPEN_SEARCH_EVENT, show)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener(OPEN_SEARCH_EVENT, show)
    }
  }, [open, show, close])

  // Ask the server (debounced; a newer query cancels the one in flight).
  const trimmed = query.trim()
  const remoteKey = trimmed.length < SEARCH_MIN_CHARS ? '' : trimmed
  useEffect(() => {
    if (!open) return
    const controller = new AbortController()
    const timer = window.setTimeout(
      async () => {
        try {
          const res = await fetch(`/api/newsroom/search?q=${encodeURIComponent(remoteKey)}`, { credentials: 'same-origin', signal: controller.signal })
          if (!res.ok) throw new Error(String(res.status))
          const body = (await res.json()) as SearchResponse
          setRemote({ query: remoteKey, groups: body.groups })
          setFailed(false)
        } catch (error) {
          if (!controller.signal.aborted) setFailed(true)
          void error
        }
      },
      remoteKey ? DEBOUNCE_MS : 0,
    )
    return () => {
      controller.abort()
      window.clearTimeout(timer)
    }
  }, [open, remoteKey])

  const groups = useMemo(() => {
    const matched = rankPlaces(trimmed, places)
    const placeItems: SearchItem[] = (trimmed ? matched.slice(0, PLACES_WITH_QUERY) : matched).map((p) => ({ ...p }))
    const server = remote && remote.query === remoteKey ? remote.groups : []
    const all: SearchGroup[] = trimmed ? [{ label: 'Go to', items: placeItems }, ...server] : [...server, { label: 'Go to', items: placeItems }]
    return all.filter((g) => g.items.length > 0)
  }, [trimmed, places, remote, remoteKey])

  const flat = useMemo(() => groups.flatMap((g) => g.items), [groups])
  const searching = Boolean(remoteKey) && remote?.query !== remoteKey && !failed
  const current = Math.min(active, Math.max(flat.length - 1, 0))

  useEffect(() => {
    if (open) inputRef.current?.focus()
  }, [open])

  useEffect(() => {
    listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' })
  }, [current, open])

  if (!open) return null

  const go = (item: SearchItem | undefined) => {
    if (!item) return
    close()
    router.push(item.href)
  }

  const onInputKey = (event: React.KeyboardEvent) => {
    if (event.key === 'ArrowDown' || (event.key === 'Tab' && !event.shiftKey)) {
      event.preventDefault()
      setActive((current + 1) % Math.max(flat.length, 1))
    } else if (event.key === 'ArrowUp' || (event.key === 'Tab' && event.shiftKey)) {
      event.preventDefault()
      setActive((current - 1 + flat.length) % Math.max(flat.length, 1))
    } else if (event.key === 'Enter') {
      event.preventDefault()
      if (event.metaKey || event.ctrlKey) {
        const item = flat[current]
        if (item) window.open(item.href, '_blank', 'noopener')
      } else go(flat[current])
    } else if (event.key === 'Escape') {
      event.preventDefault()
      close()
    }
  }

  let index = -1
  return createPortal(
    <div className="nr-palette" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div className="nr-palette__box" role="dialog" aria-modal="true" aria-label="Search the newsroom">
        <label className="nr-palette__field">
          <Icon name="search" size={16} />
          <input
            ref={inputRef}
            className="nr-palette__input"
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-controls={listId}
            aria-activedescendant={flat.length ? `${listId}-${current}` : undefined}
            aria-autocomplete="list"
            placeholder="Search articles, people, photos, or jump to a page"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setActive(0)
            }}
            onKeyDown={onInputKey}
            autoComplete="off"
            spellCheck={false}
          />
          <kbd className="nr-kbd">Esc</kbd>
        </label>
        <div ref={listRef} id={listId} role="listbox" className="nr-palette__list" aria-label="Results">
          {groups.map((group) => (
            <div key={group.label} role="group" aria-label={group.label} className="nr-palette__group">
              <div className="nr-palette__group-label" aria-hidden="true">
                {group.label}
              </div>
              {group.items.map((item) => {
                index += 1
                const i = index
                return (
                  <Link
                    key={`${group.label}-${item.href}`}
                    id={`${listId}-${i}`}
                    role="option"
                    aria-selected={i === current}
                    href={item.href}
                    prefetch={false}
                    className="nr-palette__item"
                    onMouseMove={() => i !== current && setActive(i)}
                    onClick={(e) => {
                      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
                      e.preventDefault()
                      go(item)
                    }}
                    tabIndex={-1}
                  >
                    {typeof item.published === 'boolean' ? <StatusIcon published={item.published} /> : <Icon name={item.icon} size={15} />}
                    <span className="nr-palette__label">{item.label}</span>
                    {item.hint && <span className="nr-palette__hint">{item.hint}</span>}
                  </Link>
                )
              })}
            </div>
          ))}
          {flat.length === 0 && (
            <p className="nr-palette__empty">{searching ? 'Searching…' : failed ? 'Search isn’t reachable right now.' : `Nothing matches “${trimmed}”.`}</p>
          )}
        </div>
        <footer className="nr-palette__foot" aria-hidden="true">
          <span>
            <kbd className="nr-kbd">↑</kbd>
            <kbd className="nr-kbd">↓</kbd> move
          </span>
          <span>
            <kbd className="nr-kbd">Enter</kbd> open
          </span>
          <span>
            <kbd className="nr-kbd">{mod} Enter</kbd> new tab
          </span>
          {searching && <span className="nr-palette__busy">Searching…</span>}
        </footer>
      </div>
    </div>,
    document.body,
  )
}
