// The homepage's Sports block: which stories fill it. It shows what the top
// of /sports shows (the lead with its scoreboard, and the Headlines column),
// picked by the same rules from the same Sports Layout pins, so editors run
// both from the Sports Layout editor. The one difference: a story the top of
// the homepage already shows is skipped, and the next newest takes its place.
import { HEADLINE_COUNT, autoFill } from './sportsLayout'

/** The Sports Layout editor's pins, resolved to stories (null: empty, unpublished or missing) */
export type SportsPins<T> = {
  lead: T | null
  belowLead: T | null
  belowLead2: T | null
  headlines: (T | null)[]
  featured: (T | null)[]
}

type Story = { id: number | string; image?: string | null }

/**
 * The lead and the Headlines stories, in /sports's own order: every pin is
 * set aside first (so automatic slots never take a story pinned elsewhere on
 * /sports), then the lead and each headline take their pin or the newest
 * story left, those with a photo first. `articles` is newest first; `above`
 * is every story the homepage shows higher up.
 */
export function planHomeSports<T extends Story>(
  articles: T[],
  pins: SportsPins<T>,
  above: ReadonlySet<string>,
): { lead: T | null; headlines: T[] } {
  const isAbove = (a: T) => above.has(String(a.id))
  const used = new Set<number | string>()
  for (const a of articles) if (isAbove(a)) used.add(a.id)
  for (const a of [pins.lead, pins.belowLead, pins.belowLead2, ...pins.headlines, ...pins.featured]) {
    if (a) used.add(a.id)
  }
  const take = (): T | null => {
    const next = autoFill(articles, used, (a) => Boolean(a.image))
    if (next) used.add(next.id)
    return next
  }
  // A pin the homepage already shows higher up gives way, like an empty slot
  const pinned = (a: T | null) => (a && !isAbove(a) ? a : null)

  const lead = pinned(pins.lead) ?? take()
  const headlines = Array.from({ length: HEADLINE_COUNT }, (_, i) => pinned(pins.headlines[i] ?? null) ?? take()).filter(
    (a): a is T => a !== null,
  )
  return { lead, headlines }
}
