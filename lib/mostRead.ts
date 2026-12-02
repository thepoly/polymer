/**
 * Most Read: the homepage's list of the stories readers opened most.
 *
 * Rules (decided 2026-11-29 from PostHog data, windows widened to 60 days
 * and repeats allowed 2026-11-30; see docs/homepage.md):
 * - Count opens: distinct sessions with an `article_viewed` event, staff
 *   viewers excluded, over the last 60 days.
 * - Only stories published in the last 60 days; most reading
 *   is of archive stories from search, which would otherwise fill the list.
 *   60 rather than 30 so the list still has real standouts after a month
 *   without new stories (winter break).
 * - Summer freeze: from May 1 through August 31 (New York time) the list
 *   stays as it stood at the end of April, since traffic and publishing drop.
 * - The page shows the top MOST_READ_COUNT stories, even ones the top of the
 *   homepage also shows: it's the real ranking, not what's left over.
 *
 * Reads PostHog's query API with a personal API key (`query:read` only). If
 * the key or project id is unset, or the query fails, it returns null and the
 * caller falls back to the newest stories.
 */

const DAY_MS = 24 * 60 * 60 * 1000
const HOUR_MS = 60 * 60 * 1000

export const MOST_READ_VIEW_DAYS = 60
export const MOST_READ_MAX_AGE_DAYS = 60
/** Ranked candidates to fetch; leaves room to skip ones since unpublished */
const CANDIDATES = 30
const QUERY_TIMEOUT_MS = 5000
/** How long to wait before asking PostHog again after a failure */
const RETRY_AFTER_MS = 5 * 60 * 1000

export type MostReadWindow = {
  /** End of the counted period: the current hour, or the start of the summer freeze */
  end: Date
  /** Start of the counted views */
  viewsFrom: Date
  /** Oldest publish date a story may have */
  publishedFrom: Date
  /** True from May 1 through August 31 */
  frozen: boolean
}

function newYorkYearMonth(date: Date): { year: number; month: number } {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    year: 'numeric',
    month: 'numeric',
  }).formatToParts(date)
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value)
  return { year: get('year'), month: get('month') }
}

/** The period Most Read counts at `now` */
export function mostReadWindow(now: Date = new Date()): MostReadWindow {
  const { year, month } = newYorkYearMonth(now)
  const frozen = month >= 5 && month <= 8
  // May 1, 00:00 in New York (EDT, UTC-4). Otherwise the current hour, so the
  // period (and the cache key) only moves once an hour.
  const end = frozen
    ? new Date(Date.UTC(year, 4, 1, 4))
    : new Date(Math.floor(now.getTime() / HOUR_MS) * HOUR_MS)
  return {
    end,
    viewsFrom: new Date(end.getTime() - MOST_READ_VIEW_DAYS * DAY_MS),
    publishedFrom: new Date(end.getTime() - MOST_READ_MAX_AGE_DAYS * DAY_MS),
    frozen,
  }
}

/**
 * The first `count` stories of `rankedIds` that are in `stories` (published,
 * recent enough), in rank order.
 */
export function pickMostRead<T>(rankedIds: string[], stories: Map<string, T>, count: number): T[] {
  const picked: T[] = []
  for (const id of rankedIds) {
    if (picked.length >= count) break
    const story = stories.get(id)
    if (story) picked.push(story)
  }
  return picked
}

function config() {
  const key = process.env.POSTHOG_PERSONAL_API_KEY
  const project = process.env.POSTHOG_PROJECT_ID
  if (!key || !project || !/^\d+$/.test(project)) return null
  const host = (process.env.POSTHOG_API_HOST || 'https://us.posthog.com').replace(/\/$/, '')
  return { key, project, host }
}

const unix = (date: Date) => Math.floor(date.getTime() / 1000)

/** Article ids, most opened first. Every value in the query is a number or a date the server made. */
async function queryRanking(period: MostReadWindow): Promise<string[]> {
  const cfg = config()
  if (!cfg) throw new Error('PostHog query key not configured')
  // A day's slack on the publish date: the event stores it with a UTC offset,
  // and Payload checks the exact date afterwards.
  const publishedFromDay = new Date(period.publishedFrom.getTime() - DAY_MS).toISOString().slice(0, 10)
  const query = `
    SELECT toString(properties.article_id) AS article_id,
      count(DISTINCT properties.$session_id) AS readers
    FROM events
    WHERE event = 'article_viewed'
      AND properties.article_id IS NOT NULL
      AND coalesce(toString(properties.is_staff_viewer), 'false') NOT IN ('true', '1')
      AND timestamp >= fromUnixTimestamp(${unix(period.viewsFrom)})
      AND timestamp < fromUnixTimestamp(${unix(period.end)})
      AND substring(toString(properties.published_date), 1, 10) >= '${publishedFromDay}'
    GROUP BY article_id
    ORDER BY readers DESC, article_id DESC
    LIMIT ${CANDIDATES}`

  const res = await fetch(`${cfg.host}/api/projects/${cfg.project}/query/`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${cfg.key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: { kind: 'HogQLQuery', query }, name: 'homepage-most-read' }),
    signal: AbortSignal.timeout(QUERY_TIMEOUT_MS),
    cache: 'no-store',
  })
  if (!res.ok) throw new Error(`PostHog query failed: HTTP ${res.status}`)
  const body = (await res.json()) as { results?: unknown[][] }
  if (!Array.isArray(body.results)) throw new Error('PostHog query returned no results array')
  return body.results.map((row) => String(row[0])).filter((id) => /^\d+$/.test(id))
}

/**
 * Longest a page waits for PostHog when there's no ranking at all yet (the
 * first page after the server starts): past this it shows the fallback (the
 * newest stories) and the ranking keeps loading for the pages after it.
 * PostHog usually answers in 1.5 to 2 s, sometimes more than 5.
 */
const COLD_WAIT_MS = 1500

/**
 * The last ranking PostHog returned and the one being fetched. Kept on
 * globalThis so it survives the dev server reloading this file.
 */
type RankingStore = {
  key: string | null
  ids: string[] | null
  inFlight: { key: string; promise: Promise<string[] | null> } | null
  failedAt: number | null
}
const STORE_KEY = '__polyMostReadRanking'
const store: RankingStore = ((globalThis as unknown as Record<string, RankingStore | undefined>)[STORE_KEY] ??= {
  key: null,
  ids: null,
  inFlight: null,
  failedAt: null,
})

/** Asks PostHog for `key`'s ranking unless it's already asking, or failed less than RETRY_AFTER_MS ago */
function refresh(key: string, period: MostReadWindow, query: typeof queryRanking): Promise<string[] | null> | null {
  if (store.inFlight?.key === key) return store.inFlight.promise
  if (store.failedAt !== null && Date.now() - store.failedAt < RETRY_AFTER_MS) return null
  const promise: Promise<string[] | null> = query(period)
    .then((ids) => {
      store.key = key
      store.ids = ids
      store.failedAt = null
      return ids
    })
    .catch((err) => {
      store.failedAt = Date.now()
      // The page falls back to the last ranking or the newest stories
      console.warn('[most-read]', err instanceof Error ? err.message : err)
      return null
    })
    .finally(() => {
      if (store.inFlight?.promise === promise) store.inFlight = null
    })
  store.inFlight = { key, promise }
  return promise
}

/**
 * Article ids, most opened first, for `period`; null when PostHog isn't
 * configured or no ranking is available in time. Never holds a page for
 * PostHog once a ranking has been fetched: a new hour (period end) shows the
 * previous hour's ranking while the new one loads, and a failed refresh keeps
 * showing the last good one. Only the first page after the server starts
 * waits, and then at most COLD_WAIT_MS. During the freeze the period end
 * doesn't move, so nothing is refetched.
 */
export async function mostReadRanking(
  period: MostReadWindow,
  { query = queryRanking, coldWaitMs = COLD_WAIT_MS }: { query?: typeof queryRanking; coldWaitMs?: number } = {},
): Promise<string[] | null> {
  if (!config() && query === queryRanking) return null
  const key = period.end.toISOString()
  if (store.key === key && store.ids) return store.ids
  const refreshing = refresh(key, period, query)
  if (store.ids) return store.ids
  if (!refreshing) return null
  let timer: ReturnType<typeof setTimeout> | undefined
  const late = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), coldWaitMs)
  })
  try {
    return await Promise.race([refreshing, late])
  } finally {
    clearTimeout(timer)
  }
}

/** Forgets the stored ranking (tests) */
export function resetMostReadRanking() {
  store.key = null
  store.ids = null
  store.inFlight = null
  store.failedAt = null
}
