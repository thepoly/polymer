'use client'

import React, { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { mineOnBoard, type CopyPart, type CopyPerson } from '@/lib/copyMine'
import type { CopyBoard } from '@/lib/copySheet'
import type { CopySection, CopyStep, CopyStory } from '@/lib/copySheetParse'
import { COPY_SHEET_HEADER } from '@/lib/copySheetParse'
import { Icon } from '../Icon'
import { StatusIcon } from '../StatusIcon'

type Props = {
  initialBoard: CopyBoard
  refreshMs: number
  /** The signed-in person, for "Yours" (null without a first name). */
  me: CopyPerson | null
}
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

export function CopyFeed({ initialBoard, refreshMs, me }: Props) {
  const [board, setBoard] = useState(initialBoard)
  const [changed, setChanged] = useState<{ rows: Set<string>; at: string }>({ rows: new Set(), at: '' })
  const [offline, setOffline] = useState(false)
  const [onlyMine, setOnlyMine] = useState(false)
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
  const mine = useMemo(() => (good && me ? mineOnBoard(good.stories, me) : null), [good, me])
  const showMine = Boolean(mine && (mine.rows.size > 0 || onlyMine))
  const shown = good ? (onlyMine && mine ? good.stories.filter((s) => mine.rows.has(s.row)) : good.stories) : []

  return (
    <div className="nr-copy">
      <header className="nr-copy__head">
        <div className="nr-copy__headline">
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
        <div className="nr-copy__actions">
          {showMine && mine && (
            <button
              type="button"
              className={`nr-button nr-copy__mine ${onlyMine ? 'nr-copy__mine--on' : ''}`}
              aria-pressed={onlyMine}
              onClick={() => setOnlyMine((v) => !v)}
              title={onlyMine ? 'Show every story' : 'Show only the stories you’re on'}
            >
              Yours <span className="nr-copy__mine-count">{mine.rows.size}</span>
              {mine.waiting > 0 && (
                <span className="nr-copy__mine-waiting">
                  · {mine.waiting} {mine.waiting === 1 ? 'read' : 'reads'} waiting
                </span>
              )}
            </button>
          )}
          {sheetUrl && (
          <a href={sheetUrl} target="_blank" rel="noopener noreferrer" className="nr-button">
            Open sheet <Icon name="right" size={13} />
          </a>
          )}
        </div>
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
      ) : shown.length === 0 ? (
        <div className="nr-empty">You’re not on any story on the {board.tab} tab.</div>
      ) : (
        <CopyTable stories={shown} changed={changed} mine={mine?.rows ?? null} />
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
  { label: '1st', from: 5, span: 1 },
  { label: '2nd', from: 6, span: 1 },
  { label: '3rd', from: 7, span: 3 },
  { label: 'Final', from: 10, span: 1 },
  { label: 'Status', from: 11, span: 2 },
]

const COLUMNS: { label: string; hint: string }[] = [
  { label: 'Author', hint: 'Author' },
  { label: 'Photo', hint: 'Photo' },
  { label: 'Senior editor', hint: 'Structural edit by a senior editor' },
  { label: 'Reader', hint: '1st read' },
  { label: 'Reader', hint: '2nd read' },
  { label: 'Section editor', hint: '3rd read: the section editor reads it and suggests more' },
  { label: 'Changes', hint: 'Every suggestion from the first three reads was read or applied' },
  { label: 'Senior editor', hint: 'One more senior editor looks it over' },
  { label: 'EIC / board', hint: 'EIC / senior board sign-off' },
  { label: 'Published', hint: 'Published' },
  { label: 'Pushed', hint: 'Held to a later issue' },
]

function CopyTable({ stories, changed, mine }: { stories: CopyStory[]; changed: { rows: Set<string>; at: string }; mine: Map<number, CopyPart[]> | null }) {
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
        <span className="nr-copy__frozen" title="Section (the colored square) and title">
          Story
        </span>
        {COLUMNS.map((c, i) => (
          <span key={i} title={c.hint}>
            {c.label}
          </span>
        ))}
      </div>
      {stories.map((story) => {
        const flash = changed.rows.has(storyKey(story))
        return <StoryRow key={`${storyKey(story)}${flash ? `-${changed.at}` : ''}`} story={story} flash={flash} parts={mine?.get(story.row) ?? null} />
      })}
    </div>
  )
}

/** Your parts on a story, for the tooltip on the row's mark. */
const PART_NAMES: Record<CopyPart['step'], string> = {
  author: 'you wrote it',
  structural: 'structural edit',
  first: '1st read',
  second: '2nd read',
  third: '3rd read (your section)',
  senior: 'senior editor',
}

function StoryRow({ story, flash, parts }: { story: CopyStory; flash: boolean; parts: CopyPart[] | null }) {
  const section = story.section ? SECTION_NAMES[story.section] : null
  const has = (step: CopyPart['step']) => Boolean(parts?.some((p) => p.step === step))
  const waiting = Boolean(parts?.some((p) => p.waiting))
  return (
    <div className={['nr-row nr-copy__row', flash && 'nr-copy__row--changed', parts && 'nr-copy__row--mine', waiting && 'nr-copy__row--waiting'].filter(Boolean).join(' ')}>
      <span className="nr-copy__frozen" title={parts ? `Yours: ${parts.map((p) => PART_NAMES[p.step] + (p.waiting ? ' (waiting on you)' : '')).join(', ')}` : undefined}>
        <span className="nr-copy__title">
          {/* The section as its color, to keep the table narrow; the word is in the tooltip. */}
          <span
            className={`nr-dot nr-copy__dot ${story.section ? `nr-dot--${story.section}` : 'nr-copy__dot--none'}`}
            title={section ?? 'No section'}
            role="img"
            aria-label={section ?? 'No section'}
          />
          {story.docUrl ? (
            <a href={story.docUrl} target="_blank" rel="noopener noreferrer" className="nr-copy__title-text" title={story.docTitle ? `${story.title}: open “${story.docTitle}”` : story.title}>
              {story.title}
            </a>
          ) : (
            <span className="nr-copy__title-text" title={story.docTitle ? `${story.title} (doc “${story.docTitle}” has no link in the sheet)` : story.title}>{story.title}</span>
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
      <span className={`nr-copy__cell nr-copy__text ${has('author') ? 'nr-copy__cell--you nr-copy__you' : ''}`} title={story.author || undefined}>
        {story.author || <span className="nr-copy__none">—</span>}
      </span>
      <Check done={story.photo} label="Photo" />
      <Step step={story.structural} optional you={has('structural')} />
      <Step step={story.first} you={has('first')} />
      <Step step={story.second} you={has('second')} />
      <Check done={story.sectionEditor} label="3rd read (section editor)" you={has('third')} />
      <Check done={story.changes} label="Changes" />
      <span className={`nr-copy__cell ${has('senior') ? 'nr-copy__cell--you' : ''}`} title={story.seniorEditor ? `Senior editor: ${story.seniorEditor}` : 'No senior editor yet'}>
        {story.seniorEditor ? <span className={`nr-copy__name ${has('senior') ? 'nr-copy__you' : ''}`}>{story.seniorEditor}</span> : <span className="nr-copy__none">—</span>}
      </span>
      <Check done={story.final} label="Final (EIC / senior board)" />
      <span className="nr-copy__cell" title={story.published ? 'Published' : 'Not published'}>
        {story.published ? <StatusIcon published /> : <Mark state="empty" />}
      </span>
      <Check done={story.pushed} label="Pushed to a later issue" tone="neutral" />
    </div>
  )
}

/** A read with a person: ✓ name when done, ○ name while reading, — when nobody's on it. */
function Step({ step, optional = false, you = false }: { step: CopyStep; optional?: boolean; you?: boolean }) {
  if (!step.name && !step.done) {
    return (
      <span className="nr-copy__cell" title={optional ? 'Not needed / not assigned' : 'Nobody assigned yet'}>
        <span className="nr-copy__none">—</span>
      </span>
    )
  }
  return (
    <span className={`nr-copy__cell ${you ? 'nr-copy__cell--you' : ''}`} title={`${step.name ?? 'Done'}${step.done ? ': done' : ': reading'}`}>
      <Mark state={step.done ? 'done' : 'waiting'} />
      {step.name && <span className={['nr-copy__name', !step.done && 'nr-copy__name--waiting', you && 'nr-copy__you'].filter(Boolean).join(' ')}>{step.name}</span>}
    </span>
  )
}

function Check({ done, label, tone = 'good', you = false }: { done: boolean; label: string; tone?: 'good' | 'neutral'; you?: boolean }) {
  return (
    <span className={`nr-copy__cell ${you ? 'nr-copy__cell--you' : ''}`} title={`${label}: ${done ? 'yes' : 'not yet'}${you ? ' (yours)' : ''}`}>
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
