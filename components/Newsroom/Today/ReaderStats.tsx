'use client'

import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import type { ReaderStats as Stats, StatsSection, TopStory } from '@/lib/readerStats'
import { STORY_DAYS } from '@/lib/readerStats'

/**
 * Readership at the bottom of the newsroom landing page (lib/readerStats.ts):
 * four numbers for this semester, daily readers over 8 weeks, and the most
 * read new and archive stories of the last 30 days. Loaded after the page
 * renders, so PostHog never slows it.
 */

/** The counts are from production's PostHog project, so stories link to the live site. */
const PUBLIC_SITE = 'https://poly.rpi.edu'

const SECTION_NAMES: Record<StatsSection, string> = { news: 'News', features: 'Features', opinion: 'Opinion', sports: 'Sports' }

const whole = new Intl.NumberFormat('en-US')
const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 })
const n = (value: number) => (value >= 10_000 ? compact.format(value) : whole.format(value))
const dayFmt = new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' })
const longDayFmt = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'short', day: 'numeric', timeZone: 'UTC' })
const tickFmt = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })
const hourFmt = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/New_York' })
const pubFmt = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'America/New_York' })
const yearFmt = new Intl.DateTimeFormat('en-US', { year: 'numeric', timeZone: 'America/New_York' })

/** A YYYY-MM-DD day as a Date at noon UTC (formatted in UTC, so it never shifts a day). */
const asDate = (day: string) => new Date(`${day}T12:00:00Z`)
const DAY_MS = 24 * 60 * 60 * 1000

type Load = { state: 'loading' } | { state: 'off' } | { state: 'error' } | { state: 'ok'; stats: Stats }

export function ReaderStats() {
  const [load, setLoad] = useState<Load>({ state: 'loading' })

  useEffect(() => {
    let cancelled = false
    fetch('/api/newsroom/stats', { credentials: 'same-origin', cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
      .then((body: { stats: Stats | null; configured: boolean }) => {
        if (cancelled) return
        if (body.stats) setLoad({ state: 'ok', stats: body.stats })
        else setLoad({ state: body.configured ? 'error' : 'off' })
      })
      .catch(() => !cancelled && setLoad({ state: 'error' }))
    return () => {
      cancelled = true
    }
  }, [])

  if (load.state === 'off') return null

  return (
    <section className="nr-stats" aria-labelledby="nr-stats-title">
      <header className="nr-stats__head">
        <h2 id="nr-stats-title" className="nr-copy__heading">
          Readers
        </h2>
        <p className="nr-copy__meta">
          {load.state === 'ok' ? (
            <>
              This semester, since {tickFmt.format(asDate(load.stats.start))} · updated {hourFmt.format(new Date(load.stats.fetchedAt))}
            </>
          ) : load.state === 'loading' ? (
            'Loading from PostHog…'
          ) : (
            'PostHog can’t be reached right now.'
          )}
        </p>
      </header>
      {load.state === 'ok' ? <StatsBody stats={load.stats} /> : <div className="nr-stats__placeholder" aria-hidden="true" />}
    </section>
  )
}

function StatsBody({ stats }: { stats: Stats }) {
  const since = `Since ${tickFmt.format(asDate(stats.start))}`
  // Days so far this semester, for the per-day averages (a few hours either way doesn't show).
  const days = Math.max((Date.parse(stats.end) - Date.parse(`${stats.start}T00:00:00Z`)) / DAY_MS, 1)
  const perDay = (value: number) => `about ${n(Math.round(value / days))} a day`
  return (
    <>
      <div className="nr-stats__tiles">
        <Tile label="Readers" value={stats.current.readers} sub={perDay(stats.current.readers)} hint={`People who read at least one story (each visit counts once; staff excluded). ${since}`} />
        <Tile label="Story views" value={stats.current.views} sub={perDay(stats.current.views)} hint={`Times a story was opened. ${since}`} />
        <Tile label="Stories read" value={stats.current.stories} sub="old ones included" hint={`Different stories opened at least once, old ones included. ${since}`} />
        <div className="nr-stats__tile" title="The day with the most readers this semester">
          <span className="nr-stats__label">Busiest day</span>
          <span className="nr-stats__value">{stats.busiest ? n(stats.busiest.readers) : '—'}</span>
          <span className="nr-stats__sub">{stats.busiest ? longDayFmt.format(asDate(stats.busiest.day)) : ''}</span>
        </div>
      </div>

      <div className="nr-stats__grid nr-stats__grid--top">
        <div className="nr-stats__panel">
          <h3 className="nr-stats__title">Readers per day, last 8 weeks</h3>
          <DailyChart days={stats.daily} start={stats.start} />
        </div>
        <div className="nr-stats__panel">
          <h3 className="nr-stats__title">
            Most read new stories <span className="nr-stats__span">last {STORY_DAYS} days</span>
          </h3>
          <StoryList stories={stats.newStories} empty={`No story from the last ${STORY_DAYS} days has been read.`} archive={false} />
          <h3 className="nr-stats__title nr-stats__title--spaced">
            Most read from the archive <span className="nr-stats__span">last {STORY_DAYS} days</span>
          </h3>
          <StoryList stories={stats.archiveStories} empty={`No archive story was read in the last ${STORY_DAYS} days.`} archive />
        </div>
      </div>
    </>
  )
}

/** A semester total with one line under it. */
function Tile({ label, value, sub, hint }: { label: string; value: number; sub: string; hint: string }) {
  return (
    <div className="nr-stats__tile" title={hint}>
      <span className="nr-stats__label">{label}</span>
      <span className="nr-stats__value">{n(value)}</span>
      <span className="nr-stats__sub">{sub}</span>
    </div>
  )
}

/** Clean axis steps: 1, 2 or 5 times a power of ten. */
function niceStep(max: number, ticks = 3) {
  const raw = Math.max(max, 1) / ticks
  const power = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 5, 10].map((m) => m * power).find((s) => s >= raw) ?? 10 * power
  return step
}

/** Shortest plot; the chart grows to fill its panel when the lists beside it are taller. */
const MIN_PLOT_H = 132
const AXIS_H = 18
const LABEL_W = 34
const TOP_PAD = 16

/**
 * Columns, one per New York day, filling the panel's width and height. Days
 * this semester are dark, earlier ones gray. The tallest column carries its value; hover, or focus and the arrow
 * keys, show any day's. A table with every day is there for screen readers.
 */
function DailyChart({ days, start }: { days: { day: string; readers: number }[]; start: string }) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ width: 0, height: 0 })
  const { width } = size
  const [active, setActive] = useState<number | null>(null)
  const tableId = useId()

  useLayoutEffect(() => {
    const el = wrapRef.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) =>
      setSize({ width: Math.floor(entry.contentRect.width), height: Math.floor(entry.contentRect.height) }),
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const PLOT_H = Math.max(MIN_PLOT_H, size.height - TOP_PAD - AXIS_H)
  const max = Math.max(...days.map((d) => d.readers), 1)
  const step = niceStep(max)
  const top = Math.ceil(max / step) * step
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step)
  const plotW = Math.max(width - LABEL_W, 0)
  const slot = days.length ? plotW / days.length : 0
  const barW = Math.max(Math.min(24, slot - 2), 1)
  const y = (v: number) => TOP_PAD + PLOT_H - (v / top) * PLOT_H
  const peak = days.reduce((best, d, i) => (d.readers > days[best].readers ? i : best), 0)
  // Week ticks: every 7th day back from today, thinned when they'd crowd.
  const every = slot * 7 < 44 ? 14 : 7
  const xTicks = days.map((_, i) => i).filter((i) => (days.length - 1 - i) % every === 0)

  const pick = (clientX: number, rect: DOMRect) => {
    const i = Math.floor((clientX - rect.left - LABEL_W) / slot)
    setActive(i >= 0 && i < days.length ? i : null)
  }
  const shown = active ?? null
  const tipLeft = shown !== null ? Math.min(Math.max(LABEL_W + shown * slot + slot / 2, 70), width - 70) : 0
  const today = days.length - 1

  return (
    <div ref={wrapRef} className="nr-chart">
      {width > 0 && (
        <svg
          width={width}
          height={TOP_PAD + PLOT_H + AXIS_H}
          role="img"
          aria-label={`Readers per day for the last ${days.length} days; most on ${dayFmt.format(asDate(days[peak].day))} with ${whole.format(days[peak].readers)}. Table follows.`}
          aria-describedby={tableId}
          tabIndex={0}
          onPointerMove={(e) => pick(e.clientX, e.currentTarget.getBoundingClientRect())}
          onPointerLeave={() => setActive(null)}
          onBlur={() => setActive(null)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
              e.preventDefault()
              const from = active ?? today
              setActive(Math.min(Math.max(from + (e.key === 'ArrowRight' ? 1 : -1), 0), today))
            } else if (e.key === 'Home' || e.key === 'End') {
              e.preventDefault()
              setActive(e.key === 'Home' ? 0 : today)
            }
          }}
          onFocus={() => setActive(today)}
        >
          {ticks.map((t) => (
            <g key={t}>
              <line x1={LABEL_W} x2={width} y1={y(t) + 0.5} y2={y(t) + 0.5} className={t === 0 ? 'nr-chart__base' : 'nr-chart__grid'} />
              <text x={LABEL_W - 6} y={y(t)} className="nr-chart__tick" textAnchor="end" dominantBaseline="middle">
                {t >= 10_000 ? compact.format(t) : whole.format(t)}
              </text>
            </g>
          ))}
          {days.map((d, i) => {
            const h = Math.max((d.readers / top) * PLOT_H, d.readers > 0 ? 1 : 0)
            const recent = d.day >= start
            return (
              <rect
                key={d.day}
                x={LABEL_W + i * slot + (slot - barW) / 2}
                y={TOP_PAD + PLOT_H - h}
                width={barW}
                height={h}
                className={['nr-chart__bar', recent && 'nr-chart__bar--recent', i === shown && 'nr-chart__bar--active'].filter(Boolean).join(' ')}
              />
            )
          })}
          {/* The one direct label: the tallest day */}
          <text x={LABEL_W + peak * slot + slot / 2} y={y(days[peak].readers) - 5} className="nr-chart__peak" textAnchor="middle">
            {whole.format(days[peak].readers)}
          </text>
          {xTicks.map((i) => (
            <text key={i} x={LABEL_W + i * slot + slot / 2} y={TOP_PAD + PLOT_H + 13} className="nr-chart__tick" textAnchor="middle">
              {i === today ? 'Today' : tickFmt.format(asDate(days[i].day))}
            </text>
          ))}
        </svg>
      )}
      {shown !== null && width > 0 && (
        <div className="nr-chart__tip" style={{ left: tipLeft }} aria-hidden="true">
          <strong>{whole.format(days[shown].readers)}</strong> readers
          <span>
            {dayFmt.format(asDate(days[shown].day))}
            {shown === today ? ' (so far)' : ''}
          </span>
        </div>
      )}
      <table id={tableId} className="nr-sr-only">
        <caption>Readers per day</caption>
        <tbody>
          {days.map((d) => (
            <tr key={d.day}>
              <th scope="row">{dayFmt.format(asDate(d.day))}</th>
              <td>{whole.format(d.readers)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function StoryList({ stories, empty, archive }: { stories: TopStory[]; empty: string; archive: boolean }) {
  if (stories.length === 0) return <p className="nr-stats__empty">{empty}</p>
  const max = Math.max(...stories.map((s) => s.readers), 1)
  return (
    <ol className="nr-stories">
      {stories.map((s, i) => {
        const published = s.publishedDate ? new Date(s.publishedDate) : null
        const when = published && !Number.isNaN(published.getTime()) ? (archive ? yearFmt : pubFmt).format(published) : ''
        const section = s.section ? SECTION_NAMES[s.section] : 'No section'
        return (
          <li key={`${s.path ?? s.title}-${i}`} className="nr-stories__row">
            <span className="nr-stories__rank">{i + 1}</span>
            <span className={`nr-dot ${s.section ? `nr-dot--${s.section}` : 'nr-copy__dot--none'}`} title={section} role="img" aria-label={section} />
            {s.path ? (
              <a href={`${PUBLIC_SITE}${s.path}`} target="_blank" rel="noopener noreferrer" className="nr-stories__title" title={s.title}>
                {s.title}
              </a>
            ) : (
              <span className="nr-stories__title" title={s.title}>
                {s.title}
              </span>
            )}
            <span className="nr-stories__when">{when}</span>
            <span className="nr-stories__track" aria-hidden="true">
              <span style={{ width: `${(s.readers / max) * 100}%` }} />
            </span>
            <span className="nr-stories__readers" title={`${whole.format(s.readers)} readers in the last ${STORY_DAYS} days`}>
              {whole.format(s.readers)}
            </span>
          </li>
        )
      })}
    </ol>
  )
}
