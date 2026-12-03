/**
 * Newsroom search (⌘K / Ctrl+K, or "/" anywhere in the newsroom): the pure
 * parts, so they can be unit tested. The palette is
 * components/Newsroom/Search; the server half is app/api/newsroom/search.
 */

/** A page in the newsroom the palette can jump to (built from the sidebar). */
export type SearchPlace = { label: string; href: string; icon: string; hint?: string }

export type SearchItem = {
  label: string
  href: string
  icon: string
  /** Muted text after the label: section, role, collection. */
  hint?: string
  /** Articles: drawn with the draft / published icon. */
  published?: boolean
}

export type SearchGroup = { label: string; items: SearchItem[] }

export type SearchResponse = { groups: SearchGroup[] }

/** Shortest and longest query the server searches. Shorter = recent articles only. */
export const SEARCH_MIN_CHARS = 2
export const SEARCH_MAX_CHARS = 120

function fold(value: string) {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
}

/**
 * Places whose label matches the query, best first: the whole label, then
 * the start of the label, then the start of a word, then anywhere. Every
 * word of the query has to match ("feat lay" finds Features Layout). An
 * empty query keeps every place in sidebar order.
 */
export function rankPlaces(query: string, places: SearchPlace[]): SearchPlace[] {
  const q = fold(query)
  if (!q) return places
  const words = q.split(/\s+/)
  const scored: { place: SearchPlace; score: number; index: number }[] = []
  places.forEach((place, index) => {
    const label = fold(`${place.label} ${place.hint ?? ''}`)
    if (!words.every((w) => label.includes(w))) return
    const name = fold(place.label)
    const score = name === q ? 0 : name.startsWith(q) ? 1 : words.every((w) => new RegExp(`(^|[^a-z0-9])${escape(w)}`).test(label)) ? 2 : 3
    scored.push({ place, score, index })
  })
  return scored.sort((a, b) => a.score - b.score || a.index - b.index).map((s) => s.place)
}

function escape(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/**
 * An article's slug when the query is one of its addresses: a pasted URL
 * ("https://poly.rpi.edu/news/2026/11/senate-budget/") or a path
 * ("/news/2026/11/senate-budget"). Null for ordinary words.
 */
export function slugFromQuery(query: string): string | null {
  const q = query.trim()
  if (!q.includes('/')) return null
  let path = q
  try {
    if (/^https?:\/\//i.test(q)) path = new URL(q).pathname
  } catch {
    return null
  }
  const parts = path.split(/[?#]/)[0].split('/').filter(Boolean)
  const slug = parts[parts.length - 1]
  return slug && /^[a-z0-9-]+$/i.test(slug) && !/^\d+$/.test(slug) ? slug.toLowerCase() : null
}

/** Cleans what the person typed before it reaches the database. */
export function cleanQuery(raw: string | null | undefined): string {
  return (raw ?? '').replace(/\s+/g, ' ').trim().slice(0, SEARCH_MAX_CHARS)
}
