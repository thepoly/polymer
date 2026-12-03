'use client'

import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { CopyBoard } from '@/lib/copySheet'
import type { CopySection, CopyStep, CopyStory } from '@/lib/copySheetParse'
import { COPY_SHEET_HEADER } from '@/lib/copySheetParse'
import { Icon } from '../Icon'
import { StatusIcon } from '../StatusIcon'

type Props = { initialBoard: CopyBoard; refreshMs: number }
type GoodBoard = Extract<CopyBoard, { ok: true }>

const SECTION_NAMES: Record<CopySection, string> = {
  news: 'News',
  features: 'Features',
  opinion: 'Opinion',
  sports: 'Sports',
  other: 'Other',
}

const timeFmt = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', second: '2-digit', timeZone: 'America/New_York' })

/** A clock for "12 s ago" that is null during server render and hydration. */
function subscribeClock(onChange: () => void) {
  const id = window.setInterval(onChange, 5_000)
  return () => window.clearInterval(id)
}
function useNow(): number | null {
  return useSyncExternalStore(
    subscribeClock,
    () => Math.floor(Date.now() / 5_000) * 5_000,
    () => null,
  )
}

function ago(fromIso: string, now: number | null) {
  if (now === null) return null
  const s = Math.max(0, Math.round((now - Date.parse(fromIso)) / 1000))
  if (s < 10) return 'just now'
  if (s < 60) return `${s} s ago`
  const m = Math.floor(s / 60)
  return m < 60 ? `${m} min ago` : `${Math.floor(m / 60)} h ago`
}

function storyKey(story: CopyStory) {
  return `${story.row}`
}

/** Rows whose content differs from the previous copy (to flash them). */
function changedRows(prev: CopyBoard, next: CopyBoard): Set<string> {
  if (!prev.ok || !next.ok || prev.tab !== next.tab) return new Set()
  const before = new Map(prev.stories.map((s) => [storyKey(s), JSON.stringify(s)]))
  return new Set(next.stories.filter((s) => before.get(storyKey(s)) !== JSON.stringify(s)).map(storyKey))
}

export function CopyFeed({ initialBoard, refreshMs }: Props) {
  const [board, setBoard] = useState(initialBoard)
  const [changed, setChanged] = useState<{ rows: Set<string>; at: string }>({ rows: new Set(), at: '' })
  const [offline, setOffline] = useState(false)
  const boardRef = useRef(initialBoard)
  const lastPoll = useRef(0)
  const now = useNow()

  useEffect(() => {
    let cancelled = false
    lastPoll.current = Date.now()

    async function poll() {
      lastPoll.current = Date.now()
      try {
        const res = await fetch('/api/newsroom/copy-feed', { cache: 'no-store', credentials: 'same-origin' })
        if (!res.ok) throw new Error(String(res.status))
        const next = (await res.json()) as CopyBoard
        if (cancelled) return
        setOffline(false)
        if (next.fetchedAt === boardRef.current.fetchedAt) return
        setChanged({ rows: changedRows(boardRef.current, next), at: next.fetchedAt })
        boardRef.current = next
        setBoard(next)
      } catch {
        if (!cancelled) setOffline(true)
      }
    }

    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') void poll()
    }, refreshMs)
    const onVisible = () => {
      if (document.visibilityState === 'visible' && Date.now() - lastPoll.current >= refreshMs) void poll()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      cancelled = true
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [refreshMs])

  const good = board.ok ? board : null
  const inCopy = good?.stories.filter((s) => !s.published && !s.pushed) ?? []
  const held = good?.stories.filter((s) => s.pushed && !s.published) ?? []
  const published = good?.stories.filter((s) => s.published) ?? []
  const sheetUrl = board.sheetUrl

  return (
    <div className="nr-copy">
      <header className="nr-copy__head">
        <div>
          <h2 className="nr-copy__heading">Copy desk{board.tab ? ` · ${board.tab}` : ''}</h2>
          <p className="nr-copy__meta">
            {good && (
              <>
                {good.stories.length} {good.stories.length === 1 ? 'story' : 'stories'} · {inCopy.length} in copy · {published.length} published
                {held.length > 0 && ` · ${held.length} held`}
                <span className="nr-copy__sep" aria-hidden="true">
                  ·
                </span>
              </>
            )}
            <span className="nr-copy__live" title={`Checks the sheet every ${Math.round(refreshMs / 1000)} seconds`}>
              <span className={`nr-copy__pulse ${offline || good?.staleSince ? 'nr-copy__pulse--off' : ''}`} aria-hidden="true" />
              Read {timeFmt.format(new Date(board.fetchedAt))}
              {ago(board.fetchedAt, now) && ` (${ago(board.fetchedAt, now)})`}
            </span>
          </p>
        </div>
        {sheetUrl && (
          <a href={sheetUrl} target="_blank" rel="noopener noreferrer" className="nr-button">
            Open sheet <Icon name="right" size={13} />
          </a>
        )}
      </header>

      {(offline || good?.staleSince) && (
        <p className="nr-copy__notice" role="status">
          {offline ? 'Can’t reach the newsroom server. Retrying.' : 'Can’t reach the copy sheet right now. Showing the last copy read; retrying.'}
        </p>
      )}

      {!board.ok ? (
        <BoardProblem board={board} />
      ) : board.stories.length === 0 ? (
        <div className="nr-empty">No stories on the {board.tab} tab yet.</div>
      ) : (
        <CopyTable stories={board.stories} changed={changed} />
      )}
    </div>
  )
}

function BoardProblem({ board }: { board: Exclude<CopyBoard, GoodBoard> }) {
  return (
    <div className="nr-empty nr-copy__problem">
      <p>{board.message}</p>
      {board.reason === 'layout-changed' && (
        <dl className="nr-copy__headers">
          <dt>Expected</dt>
          <dd>{COPY_SHEET_HEADER.join(' · ')}</dd>
          <dt>Found</dt>
          <dd>{board.found?.length ? board.found.join(' · ') : 'No header row starting SECTION, TITLE in the first rows'}</dd>
        </dl>
      )}
    </div>
  )
}

/**
 * The sheet's own columns, left to right, under its group labels (row 2 of
 * the sheet). Section and title stay put when the table scrolls sideways,
 * like the sheet's two frozen columns.
 */
const GROUPS: { label: string; from: number; span: number; hint?: string }[] = [
  { label: 'Structural', from: 4, span: 1 },
  { label: '1st (6:30)', from: 5, span: 1, hint: '1st read, done by 6:30' },
  { label: '2nd', from: 6, span: 1 },
  { label: '3rd', from: 7, span: 3 },
  { label: 'Final', from: 10, span: 1 },
  { label: 'Status', from: 11, span: 2 },
]

const COLUMNS: { label: string; hint: string }[] = [
  { label: 'Author', hint: 'Author' },
  { label: 'Photo', hint: 'Photo' },
  { label: 'Senior editor', hint: 'Structural edit by a senior editor' },
  { label: 'Reader', hint: '1st read (done by 6:30)' },
  { label: 'Reader', hint: '2nd read' },
  { label: 'Section editor', hint: '3rd read: the section editor reads it and suggests more' },
  { label: 'Changes', hint: 'Every suggestion from the first three reads was read or applied' },
  { label: 'Senior editor', hint: 'One more senior editor looks it over' },
  { label: 'EIC / board', hint: 'EIC / senior board sign-off' },
  { label: 'Published', hint: 'Published' },
  { label: 'Pushed', hint: 'Held to a later issue' },
  { label: 'Comments', hint: 'Comments' },
]

function CopyTable({ stories, changed }: { stories: CopyStory[]; changed: { rows: Set<string>; at: string } }) {
  return (
    <div className="nr-table nr-copy__table">
      <div className="nr-row nr-row--header nr-copy__row nr-copy__groups" aria-hidden="true">
        <span className="nr-copy__frozen" />
        {GROUPS.map((g) => (
          <span key={g.label} className="nr-copy__group-label" style={{ gridColumn: `${g.from} / span ${g.span}` }} title={g.hint}>
            {g.label}
          </span>
        ))}
      </div>
      <div className="nr-row nr-row--header nr-copy__row nr-copy__cols" aria-hidden="true">
        <span className="nr-copy__frozen">
          <span>Section</span>
          <span>Title</span>
        </span>
        {COLUMNS.map((c, i) => (
          <span key={i} title={c.hint}>
            {c.label}
          </span>
        ))}
      </div>
      {stories.map((story) => {
        const flash = changed.rows.has(storyKey(story))
        return <StoryRow key={`${storyKey(story)}${flash ? `-${changed.at}` : ''}`} story={story} flash={flash} />
      })}
    </div>
  )
}

function StoryRow({ story, flash }: { story: CopyStory; flash: boolean }) {
  const section = story.section ? SECTION_NAMES[story.section] : null
  return (
    <div className={`nr-row nr-copy__row ${flash ? 'nr-copy__row--changed' : ''}`}>
      <span className="nr-copy__frozen">
        <span className="nr-copy__section">
          {section ? (
            <>
              <span className={`nr-dot nr-dot--${story.section}`} />
              {section}
            </>
          ) : (
            <span className="nr-copy__none">—</span>
          )}
        </span>
        <span className="nr-copy__title">
          {story.docUrl ? (
            <a href={story.docUrl} target="_blank" rel="noopener noreferrer" title={story.docTitle ? `${story.title}: open “${story.docTitle}”` : story.title}>
              {story.title}
            </a>
          ) : (
            <span title={story.docTitle ? `${story.title} (doc “${story.docTitle}” has no link in the sheet)` : story.title}>{story.title}</span>
          )}
          {story.notesUrl ? (
            <a href={story.notesUrl} target="_blank" rel="noopener noreferrer" className="nr-copy__notes" title="Notes / recordings">
              <Icon name="link" size={12} />
            </a>
          ) : (
            story.notes && (
              <span className="nr-copy__notes" title={`Notes: ${story.notes}`}>
                <Icon name="doc" size={12} />
              </span>
            )
          )}
        </span>
      </span>
      <span className="nr-copy__cell nr-copy__text" title={story.author || undefined}>
        {story.author || <span className="nr-copy__none">—</span>}
      </span>
      <Check done={story.photo} label="Photo" />
      <Step step={story.structural} optional />
      <Step step={story.first} />
      <Step step={story.second} />
      <Check done={story.sectionEditor} label="3rd read (section editor)" />
      <Check done={story.changes} label="Changes" />
      <span className="nr-copy__cell" title={story.seniorEditor ? `Senior editor: ${story.seniorEditor}` : 'No senior editor yet'}>
        {story.seniorEditor ? <span className="nr-copy__name">{story.seniorEditor}</span> : <span className="nr-copy__none">—</span>}
      </span>
      <Check done={story.final} label="Final (EIC / senior board)" />
      <span className="nr-copy__cell" title={story.published ? 'Published' : 'Not published'}>
        {story.published ? <StatusIcon published /> : <Mark state="empty" />}
      </span>
      <Check done={story.pushed} label="Pushed to a later issue" tone="neutral" />
      <span className="nr-copy__cell nr-copy__text nr-copy__comment" title={story.comments || undefined}>
        {story.comments}
      </span>
    </div>
  )
}

/** A read with a person: ✓ name when done, ○ name while reading, — when nobody's on it. */
function Step({ step, optional = false }: { step: CopyStep; optional?: boolean }) {
  if (!step.name && !step.done) {
    return (
      <span className="nr-copy__cell" title={optional ? 'Not needed / not assigned' : 'Nobody assigned yet'}>
        <span className="nr-copy__none">—</span>
      </span>
    )
  }
  return (
    <span className="nr-copy__cell" title={`${step.name ?? 'Done'}${step.done ? ': done' : ': reading'}`}>
      <Mark state={step.done ? 'done' : 'waiting'} />
      {step.name && <span className={`nr-copy__name ${step.done ? '' : 'nr-copy__name--waiting'}`}>{step.name}</span>}
    </span>
  )
}

function Check({ done, label, tone = 'good' }: { done: boolean; label: string; tone?: 'good' | 'neutral' }) {
  return (
    <span className="nr-copy__cell" title={`${label}: ${done ? 'yes' : 'not yet'}`}>
      <Mark state={done ? (tone === 'good' ? 'done' : 'ticked') : 'empty'} />
    </span>
  )
}

function Mark({ state }: { state: 'done' | 'ticked' | 'waiting' | 'empty' }) {
  if (state === 'done' || state === 'ticked') {
    return (
      <svg className="nr-copy__mark" width="13" height="13" viewBox="0 0 14 14" aria-hidden="true">
        <path
          d="m3.2 7.3 2.5 2.5 5.1-5.3"
          stroke={state === 'done' ? 'var(--nr-green)' : 'var(--nr-text-2)'}
          strokeWidth="1.8"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    )
  }
  return (
    <svg className="nr-copy__mark" width="13" height="13" viewBox="0 0 14 14" aria-hidden="true">
      <circle cx="7" cy="7" r="4.6" fill="none" stroke={state === 'waiting' ? 'var(--nr-amber)' : 'var(--nr-line-strong)'} strokeWidth="1.5" />
    </svg>
  )
}
