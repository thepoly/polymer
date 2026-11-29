// The homepage's News block: which stories fill it. Client-safe (no Payload
// imports), so the Homepage Layout editor can use the same rules to show
// editors what the page will do with their pins.
//
// The block is a small /news: a lead with its photo, the Senate and Executive
// Board boxes beside it, and a row of story cards under both. Every slot fills
// itself with the newest News stories the page isn't already showing higher
// up. An editor can pin a story to the lead or a card; the pin holds while
// its story is within HOME_NEWS_PIN_STALE_DAYS of the newest News story, then
// gives way to the newest story again.

/** A pin holds while its story is within this many days of the newest News story */
export const HOME_NEWS_PIN_STALE_DAYS = 14
/** Stories beside the lead (the middle column), each pinnable */
export const HOME_NEWS_CARDS = 2
/** Entries each Student Government box shows on the homepage, never more (a box set to a pinned article shows that one) */
export const HOME_NEWS_GOV_ENTRIES = 2

/**
 * Editor pins, stored in the homepage layout's
 * `sectionLayouts.news.pinnedArticles` (JSON, so no migration) as
 * [lead, story 1, story 2], 0 for a slot that fills itself. That's the
 * array the Homepage Layout editor already keeps per section, so its drag,
 * swap and unpin handling carry over unchanged.
 */
export type HomeNewsPins = {
  lead: number | null
  /** By slot, HOME_NEWS_CARDS long; null slots fill themselves */
  cards: (number | null)[]
}

export const EMPTY_HOME_NEWS_PINS: HomeNewsPins = {
  lead: null,
  cards: Array.from({ length: HOME_NEWS_CARDS }, () => null),
}

const idOrNull = (value: unknown): number | null =>
  typeof value === 'number' && Number.isInteger(value) && value > 0 ? value : null

/** The pins from a `pinnedArticles` array ([lead, story 1, …]); anything missing or invalid is unpinned */
export function homeNewsPinsOf(pinnedArticles: unknown): HomeNewsPins {
  const ids = Array.isArray(pinnedArticles) ? pinnedArticles : []
  return {
    lead: idOrNull(ids[0]),
    cards: Array.from({ length: HOME_NEWS_CARDS }, (_, i) => idOrNull(ids[i + 1])),
  }
}

/** Reads the pins out of the layout's `sectionLayouts` value */
export function readHomeNewsPins(sectionLayouts: unknown): HomeNewsPins {
  const news = sectionLayouts && typeof sectionLayouts === 'object'
    ? (sectionLayouts as Record<string, unknown>).news
    : null
  return homeNewsPinsOf(news && typeof news === 'object' ? (news as Record<string, unknown>).pinnedArticles : null)
}

/** What the planner needs to know about a story */
export type HomeNewsStory = {
  id: number
  section: string
  publishedAt: string | null
  hasPhoto: boolean
}

/** Why a pin is or isn't on the page (shown in the editor) */
export type HomeNewsPinStatus =
  /** On the page in its slot */
  | 'shown'
  /** Older than HOME_NEWS_PIN_STALE_DAYS before the newest News story */
  | 'stale'
  /** Deleted, unpublished or not a News story */
  | 'unavailable'
  /** Already on the page higher up (the top), or pinned to an earlier slot */
  | 'duplicate'

export type HomeNewsPlan = {
  lead: number | null
  cards: number[]
  pinStatus: { lead: HomeNewsPinStatus | null; cards: (HomeNewsPinStatus | null)[] }
}

const DAY_MS = 24 * 60 * 60 * 1000
const time = (publishedAt: string | null) => (publishedAt ? Date.parse(publishedAt) || 0 : 0)

/** Whether a story is still fresh enough for its pin to hold, measured from the newest News story */
export function isHomeNewsPinFresh(publishedAt: string | null, anchor: number): boolean {
  const t = time(publishedAt)
  return t > 0 && anchor - t <= HOME_NEWS_PIN_STALE_DAYS * DAY_MS
}

/**
 * The pins the page will honour, by slot (null where a slot fills itself):
 * a published News story, fresh, not shown higher up the page (`above`),
 * and not pinned to an earlier slot. Pins come first, before the Student
 * Government boxes and the automatic slots, so the boxes skip them.
 */
export function resolveHomeNewsPins(
  pins: HomeNewsPins,
  byId: ReadonlyMap<number, HomeNewsStory>,
  anchor: number,
  above: ReadonlySet<number | string>,
): { lead: number | null; cards: (number | null)[]; status: HomeNewsPlan['pinStatus'] } {
  const taken = new Set<number>()
  const check = (id: number | null): [number | null, HomeNewsPinStatus | null] => {
    if (id === null) return [null, null]
    const story = byId.get(id)
    if (!story || story.section !== 'news') return [null, 'unavailable']
    if (above.has(id) || taken.has(id)) return [null, 'duplicate']
    if (!isHomeNewsPinFresh(story.publishedAt, anchor)) return [null, 'stale']
    taken.add(id)
    return [id, 'shown']
  }
  const [lead, leadStatus] = check(pins.lead)
  const cards = pins.cards.map(check)
  return {
    lead,
    cards: cards.map(([id]) => id),
    status: { lead: leadStatus, cards: cards.map(([, status]) => status) },
  }
}

/**
 * Fills the block. `pool` is the newest News stories, newest first; `exclude`
 * is everything the page already shows (the top, and the Student Government
 * boxes). Honoured pins keep their slots; the lead and empty cards take the
 * newest stories left, those with a photo first, then any.
 */
export function planHomeNews(
  pool: HomeNewsStory[],
  pins: HomeNewsPins,
  { anchor, above, exclude }: {
    /** The newest News story's time (ms) */
    anchor: number
    /** Stories the top of the page shows */
    above: ReadonlySet<number | string>
    /** Stories the Student Government boxes show */
    exclude: ReadonlySet<number | string>
  },
): HomeNewsPlan {
  const byId = new Map(pool.map((s) => [s.id, s]))
  const resolved = resolveHomeNewsPins(pins, byId, anchor, above)
  const used = new Set<number | string>([...above, ...exclude])
  if (resolved.lead !== null) used.add(resolved.lead)
  for (const id of resolved.cards) if (id !== null) used.add(id)

  const sorted = [...pool]
    .filter((s) => s.section === 'news')
    .sort((a, b) => time(b.publishedAt) - time(a.publishedAt))
  const take = (): number | null => {
    const story = sorted.find((s) => !used.has(s.id) && s.hasPhoto) ?? sorted.find((s) => !used.has(s.id))
    if (!story) return null
    used.add(story.id)
    return story.id
  }

  const lead = resolved.lead ?? take()
  const cards = resolved.cards
    .map((id) => id ?? take())
    .filter((id): id is number => id !== null)
  return { lead, cards, pinStatus: resolved.status }
}
