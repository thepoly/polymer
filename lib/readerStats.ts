/**
 * Reader stats for the newsroom landing page (Today/ReaderStats.tsx): how
 * many people read The Poly this semester and which stories they read.
 * Meant to show editors their work being read.
 *
 * Counting, the same as Most Read (lib/mostRead.ts):
 * - A "reader" is a distinct PostHog session with an `article_viewed` event
 *   (there is no reader identity across sessions); staff viewers excluded.
 * - The totals and the busiest day count "this semester": from Aug 15 (fall)
 *   or Jan 1 (spring), New York time, up to the current hour (`semesterOf`).
 * - The most-read lists count the last 30 days (STORY_DAYS); a story
 *   published in them is new, an older one is from the archive.
 * - Days in the daily chart are New York calendar days.
 *
 * PostHog takes several seconds per query, so the page never waits for it:
 * the landing page asks /api/newsroom/stats after it has rendered, the three
 * queries run in parallel at most once an hour, and the last good result is
 * served while a new hour's loads.
 */

const DAY_MS = 24 * 60 * 60 * 1000
const HOUR_MS = 60 * 60 * 1000
const QUERY_TIMEOUT_MS = 30_000
/** How long to wait before asking PostHog again after a failure */
const RETRY_AFTER_MS = 5 * 60 * 1000

/** Days in the daily chart (8 weeks) */
export const STATS_DAYS = 56
/** The fall semester starts on this New York day (MM-DD); the spring one on Jan 1. */
export const FALL_START = '08-15'
/** The most-read lists count readers over this many days, and a story published in them is new. */
export const STORY_DAYS = 30
/** Stories in each most-read list */
export const TOP_STORIES = 5

export type StatsSection = 'news' | 'features' | 'opinion' | 'sports'

export type PeriodTotals = { readers: number; views: number; stories: number }

export type TopStory = {
  title: string
  /** The article's address on the site, e.g. /news/2026/11/senate-budget */
  path: string | null
  section: StatsSection | null
  publishedDate: string | null
  readers: number
}

export type ReaderStats = {
  /** When PostHog was asked (ISO) */
  fetchedAt: string
  /** End of the counted period: the current hour (ISO) */
  end: string
  /** The semester's first New York day (YYYY-MM-DD) */
  start: string
  /** This semester's totals */
  current: PeriodTotals
  /** STATS_DAYS New York days, oldest first; today is partial */
  daily: { day: string; readers: number }[]
  /** The semester's day with the most readers */
  busiest: { day: string; readers: number } | null
  /** Most read over the last STORY_DAYS days, published in them */
  newStories: TopStory[]
  /** Most read over the last STORY_DAYS days, published before them */
  archiveStories: TopStory[]
}

const SECTIONS: StatsSection[] = ['news', 'features', 'opinion', 'sports']

/** The New York date (YYYY-MM-DD) of an instant */
export function newYorkDay(date: Date): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date)
}

/** The instant a New York day begins. */
export function newYorkMidnight(day: string): Date {
  // The offset at noon: neither semester start is near a clock change.
  const offset =
    new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', timeZoneName: 'shortOffset' })
      .formatToParts(new Date(`${day}T12:00:00Z`))
      .find((part) => part.type === 'timeZoneName')?.value ?? 'GMT-5'
  const hours = Number(offset.replace('GMT', '')) || 0
  return new Date(Date.parse(`${day}T00:00:00Z`) - hours * HOUR_MS)
}

/** The semester `end` falls in: from Aug 15 (fall) or Jan 1 (spring) of its New York year. */
export function semesterOf(end: Date): { day: string; start: Date } {
  const today = newYorkDay(end)
  const day = today.slice(5) >= FALL_START ? `${today.slice(0, 4)}-${FALL_START}` : `${today.slice(0, 4)}-01-01`
  return { day, start: newYorkMidnight(day) }
}

/** STATS_DAYS days ending on `end`'s New York day, with zero for days PostHog has no row for. */
export function fillDays(rows: [string, number][], end: Date, days = STATS_DAYS): { day: string; readers: number }[] {
  const byDay = new Map(rows.map(([day, readers]) => [day.slice(0, 10), readers]))
  const last = newYorkDay(end)
  // Step back from noon UTC on the last day, so daylight-saving changes never skip or repeat a day.
  const anchor = Date.parse(`${last}T12:00:00Z`)
  const out: { day: string; readers: number }[] = []
  for (let i = days - 1; i >= 0; i--) {
    const day = new Date(anchor - i * DAY_MS).toISOString().slice(0, 10)
    out.push({ day, readers: byDay.get(day) ?? 0 })
  }
  return out
}

/** The day with the most readers from `from` (YYYY-MM-DD) on; the earliest on a tie. */
export function busiestDay(rows: [string, number][], from: string): { day: string; readers: number } | null {
  let best: { day: string; readers: number } | null = null
  for (const [day, readers] of rows) {
    const d = day.slice(0, 10)
    if (d >= from && readers > 0 && (!best || readers > best.readers || (readers === best.readers && d < best.day))) best = { day: d, readers }
  }
  return best
}

/** Splits the most-read stories into ones published in the last STORY_DAYS days and ones from the archive, TOP_STORIES each. */
export function splitStories(stories: TopStory[], end: Date): { newStories: TopStory[]; archiveStories: TopStory[] } {
  const cutoff = end.getTime() - STORY_DAYS * DAY_MS
  const isNew = (s: TopStory) => s.publishedDate !== null && Date.parse(s.publishedDate) >= cutoff
  return {
    newStories: stories.filter(isNew).slice(0, TOP_STORIES),
    archiveStories: stories.filter((s) => !isNew(s)).slice(0, TOP_STORIES),
  }
}

function asSection(value: unknown): StatsSection | null {
  return SECTIONS.includes(value as StatsSection) ? (value as StatsSection) : null
}

const ARTICLE_PATH = /^\/(news|features|opinion|sports)\/\d{4}\/\d{2}\/[a-z0-9-]+\/?$/i

/* ── PostHog ─────────────────────────────────────────────────────────── */

function config() {
  const key = process.env.POSTHOG_PERSONAL_API_KEY
  const project = process.env.POSTHOG_PROJECT_ID
  if (!key || !project || !/^\d+$/.test(project)) return null
  const host = (process.env.POSTHOG_API_HOST || 'https://us.posthog.com').replace(/\/$/, '')
  return { key, project, host }
}

export function readerStatsConfigured(): boolean {
  return config() !== null
}

/**
 * Runs a HogQL query. PostHog's gateway sometimes gives up on a semester-long
 * query (502 to 504) that succeeds when asked again, so those are retried once.
 */
async function hogql(query: string, name: string, retry = true): Promise<unknown[][]> {
  const cfg = config()
  if (!cfg) throw new Error('PostHog query key not configured')
  const res = await fetch(`${cfg.host}/api/projects/${cfg.project}/query/`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${cfg.key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: { kind: 'HogQLQuery', query }, name }),
    signal: AbortSignal.timeout(QUERY_TIMEOUT_MS),
    cache: 'no-store',
  })
  if (retry && res.status >= 502 && res.status <= 504) return hogql(query, name, false)
  if (!res.ok) throw new Error(`PostHog query ${name} failed: HTTP ${res.status}`)
  const body = (await res.json()) as { results?: unknown[][] }
  if (!Array.isArray(body.results)) throw new Error(`PostHog query ${name} returned no results array`)
  return body.results
}

const num = (value: unknown) => (typeof value === 'number' ? value : Number(value) || 0)
const str = (value: unknown) => (value === null || value === undefined ? null : String(value))

/** Every value put into a query is a number the server computed. */
async function queryStats(end: Date): Promise<ReaderStats> {
  const t = (date: Date | number) => `fromUnixTimestamp(${Math.floor(new Date(date).getTime() / 1000)})`
  const semester = semesterOf(end)
  const notStaff = `event = 'article_viewed'
      AND coalesce(toString(properties.is_staff_viewer), 'false') NOT IN ('true', '1')`
  const sid = 'properties.$session_id'
  // The chart's 8 weeks, or back to the semester's start when that's earlier (for the busiest day).
  const dailyFrom = Math.min(semester.start.getTime(), end.getTime() - (STATS_DAYS + 1) * DAY_MS)

  const [totals, daily, stories] = await Promise.all([
    hogql(
      `SELECT uniqExact(${sid}), count(), uniqExact(properties.article_id)
      FROM events WHERE ${notStaff} AND timestamp >= ${t(semester.start)} AND timestamp < ${t(end)}`,
      'newsroom-stats-totals',
    ),
    hogql(
      `SELECT toString(toDate(toTimeZone(timestamp, 'America/New_York'))) AS day, uniqExact(${sid})
      FROM events WHERE ${notStaff} AND timestamp >= ${t(dailyFrom)} AND timestamp < ${t(end)}
      GROUP BY day ORDER BY day`,
      'newsroom-stats-daily',
    ),
    // Deep enough that the archive's five are still in it below the month's own stories.
    hogql(
      `SELECT toString(properties.article_id) AS id, any(properties.article_title), any(properties.pathname),
        any(properties.article_section), any(properties.published_date), uniqExact(${sid}) AS readers
      FROM events WHERE ${notStaff} AND timestamp >= ${t(end.getTime() - STORY_DAYS * DAY_MS)} AND timestamp < ${t(end)}
        AND properties.article_id IS NOT NULL
      GROUP BY id ORDER BY readers DESC, id DESC LIMIT 200`,
      'newsroom-stats-stories',
    ),
  ])

  const [r] = totals
  const dailyRows: [string, number][] = daily.map((row) => [String(row[0]), num(row[1])])
  const top: TopStory[] = stories.map((row) => {
    const path = str(row[2])
    return {
      title: str(row[1]) || 'Untitled',
      path: path && ARTICLE_PATH.test(path) ? path : null,
      section: asSection(row[3]),
      publishedDate: str(row[4]),
      readers: num(row[5]),
    }
  })
  return {
    fetchedAt: new Date().toISOString(),
    end: end.toISOString(),
    start: semester.day,
    current: { readers: num(r?.[0]), views: num(r?.[1]), stories: num(r?.[2]) },
    daily: fillDays(dailyRows, end),
    busiest: busiestDay(dailyRows, semester.day),
    ...splitStories(top, end),
  }
}

/* ── Cache: one fetch per hour, the last good result while the next loads ── */

type StatsStore = {
  key: string | null
  stats: ReaderStats | null
  inFlight: { key: string; promise: Promise<ReaderStats | null> } | null
  failedAt: number | null
}
const STORE_KEY = '__polyNewsroomSemesterStats'
const store: StatsStore = ((globalThis as unknown as Record<string, StatsStore | undefined>)[STORE_KEY] ??= {
  key: null,
  stats: null,
  inFlight: null,
  failedAt: null,
})

function currentHour(now = Date.now()) {
  return new Date(Math.floor(now / HOUR_MS) * HOUR_MS)
}

function refresh(end: Date): Promise<ReaderStats | null> | null {
  const key = end.toISOString()
  if (store.inFlight?.key === key) return store.inFlight.promise
  if (store.failedAt !== null && Date.now() - store.failedAt < RETRY_AFTER_MS) return null
  const promise = queryStats(end)
    .then((stats) => {
      store.key = key
      store.stats = stats
      store.failedAt = null
      return stats
    })
    .catch((err) => {
      store.failedAt = Date.now()
      console.warn('[newsroom-stats]', err instanceof Error ? err.message : err)
      return null
    })
    .finally(() => {
      if (store.inFlight?.promise === promise) store.inFlight = null
    })
  store.inFlight = { key, promise }
  return promise
}

/**
 * This hour's stats, or the last good ones while this hour's load. Waits
 * for PostHog only when there's nothing to show yet. Null when PostHog isn't
 * configured or the first fetch failed.
 */
export async function getReaderStats(): Promise<ReaderStats | null> {
  if (!config()) return null
  const end = currentHour()
  if (store.key === end.toISOString() && store.stats) return store.stats
  const refreshing = refresh(end)
  if (store.stats) return store.stats
  return refreshing ? refreshing : null
}

/** Starts this hour's fetch without waiting (the landing page calls it while it renders). */
export function warmReaderStats() {
  if (!config()) return
  const end = currentHour()
  if (store.key === end.toISOString() && store.stats) return
  void refresh(end)
}
