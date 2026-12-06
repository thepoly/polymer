'use client'

import { useEffect, useId, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import type { StyleEntry } from '@/lib/learn'
import { buildIndex, excerpt, matchRanges, search, type Range } from './searchMatch'

function Highlight({ text, ranges }: { text: string; ranges: Range[] }) {
  if (ranges.length === 0) return <>{text}</>
  const parts: React.ReactNode[] = []
  let cursor = 0
  ranges.forEach(([start, end], index) => {
    parts.push(text.slice(cursor, start), <mark key={index}>{text.slice(start, end)}</mark>)
    cursor = end
  })
  parts.push(text.slice(cursor))
  return <>{parts}</>
}

export default function StyleSearch({ entries }: { entries: StyleEntry[] }) {
  const router = useRouter()
  const listId = useId()
  const [value, setValue] = useState('')
  const [active, setActive] = useState(0)

  const [hint, setHint] = useState('')

  // Type a random headword into the empty field, hold, backspace it, repeat.
  useEffect(() => {
    if (value) return
    const pool = entries.map((entry) => entry.term).filter((term) => /^[A-Za-z][A-Za-z' ]{3,15}$/.test(term))
    if (pool.length === 0) return

    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let timer: ReturnType<typeof setTimeout>
    let word = ''
    let shown = 0
    let deleting = false

    const step = () => {
      if (still) {
        setHint(pool[Math.floor(Math.random() * pool.length)])
        return
      }
      if (!deleting) {
        if (shown === 0) word = pool[Math.floor(Math.random() * pool.length)]
        shown += 1
        setHint(word.slice(0, shown))
        if (shown === word.length) {
          deleting = true
          timer = setTimeout(step, 1300 + Math.random() * 900)
        } else {
          // Uneven keystrokes, with the odd hesitation.
          timer = setTimeout(step, 70 + Math.random() * 110 + (Math.random() < 0.12 ? 200 : 0))
        }
      } else {
        shown -= 1
        setHint(word.slice(0, shown))
        if (shown === 0) {
          deleting = false
          timer = setTimeout(step, 450 + Math.random() * 400)
        } else {
          timer = setTimeout(step, 32 + Math.random() * 38)
        }
      }
    }

    timer = setTimeout(step, 600)
    return () => clearTimeout(timer)
  }, [entries, value])

  const query = value.trim()
  const index = useMemo(() => buildIndex(entries), [entries])
  const results = useMemo(() => search(index, query), [index, query])

  const hrefFor = (entry: { id: string }) => `/learn/style-guide#${entry.id}`

  // Keep the highlighted result on screen when stepping through a long list.
  const move = (next: number) => {
    setActive(next)
    document.getElementById(`${listId}-${next}`)?.scrollIntoView({ block: 'nearest' })
  }

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      move(Math.min(active + 1, results.length - 1))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      move(Math.max(active - 1, 0))
    } else if (event.key === 'Enter' && results[active]) {
      event.preventDefault()
      router.push(hrefFor(results[active].entry))
    } else if (event.key === 'Escape') {
      setValue('')
      setHint('')
    }
  }

  return (
    <div className="learn-search">
      <input
        type="search"
        role="combobox"
        aria-label="Search the style guide"
        aria-expanded={results.length > 0}
        aria-controls={listId}
        aria-activedescendant={results[active] ? `${listId}-${active}` : undefined}
        aria-autocomplete="list"
        autoComplete="off"
        spellCheck={false}
        placeholder={hint}
        value={value}
        onChange={(event) => {
          setValue(event.target.value)
          setActive(0)
          // Wipe the example so it starts from a blank field once this is cleared.
          setHint('')
        }}
        onKeyDown={onKeyDown}
      />
      <ul id={listId} role="listbox" aria-label="Style guide entries">
        {results.map(({ entry, match }, index) => {
          const snippet = excerpt(entry.text, matchRanges(entry.text, match, entry.term))
          return (
            <li
              key={entry.id}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={index === active}
              onMouseEnter={() => setActive(index)}
            >
              <Link href={hrefFor(entry)} tabIndex={-1}>
                <strong>
                  <Highlight text={entry.term} ranges={matchRanges(entry.term, match)} />
                </strong>
                <span>
                  <Highlight text={snippet.text} ranges={snippet.ranges} />
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
      {query && results.length === 0 && <p role="status">No entry for “{query}”.</p>}
    </div>
  )
}
