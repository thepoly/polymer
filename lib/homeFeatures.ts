// The homepage's Features block: which stories fill it. It's the top of
// /features, trimmed: the cover, the two newest photo stories after it and a
// short list of the next ones (no pitch). The cover follows the Features
// Layout editor's cover pin by /features's own rule (held while fresh and with
// a photo), so editors run both from that editor. A story the homepage's top
// already shows is skipped, and the next newest takes its place.
//
// /features also sets aside its photo reel's stories and pinned section leads
// before filling its top; the homepage has neither, so its list can name a
// story /features shows further down.
import {
  PIN_STALE_DAYS,
  SECTION_WINDOW_DAYS,
  TOP_LEFT,
  TOP_RIGHT,
  anchorOf,
  isWithin,
  type FrontStory,
} from './featuresFront'

export type HomeFeaturesPlan = {
  cover: number | null
  /** Photo stories beside the cover, newest first */
  left: number[]
  /** The next newest, listed */
  right: number[]
}

const time = (s: FrontStory) => (s.publishedAt ? Date.parse(s.publishedAt) || 0 : 0)

/**
 * `stories` is every Features story the page loaded; `coverPin` the Features
 * Layout's cover pin; `above` every story the homepage's top shows. Windows are
 * measured from the newest Features story, as on /features. No cover (no
 * story with a photo in the window) means no block.
 */
export function planHomeFeatures(
  stories: FrontStory[],
  coverPin: number | null,
  above: ReadonlySet<string>,
): HomeFeaturesPlan {
  const anchor = anchorOf(stories)
  const pool = [...stories]
    .sort((a, b) => time(b) - time(a))
    .filter((s) => !above.has(String(s.id)) && isWithin(s.publishedAt, anchor, SECTION_WINDOW_DAYS))

  const pinned = coverPin != null ? pool.find((s) => s.id === coverPin) : undefined
  const cover =
    (pinned && pinned.hasPhoto && isWithin(pinned.publishedAt, anchor, PIN_STALE_DAYS) ? pinned : undefined) ??
    pool.find((s) => s.hasPhoto)
  if (!cover) return { cover: null, left: [], right: [] }

  const rest = pool.filter((s) => s !== cover)
  const left = rest.filter((s) => s.hasPhoto).slice(0, TOP_LEFT)
  const right = rest.filter((s) => !left.includes(s)).slice(0, TOP_RIGHT)
  return { cover: cover.id, left: left.map((s) => s.id), right: right.map((s) => s.id) }
}
