// The homepage's top: its layouts and how their story slots fill. The dev
// server's corner switcher (components/FrontPage/top/TempLayoutPicker.tsx)
// lists every layout here. (The old II to IV and the zodiac skeletons were
// removed on 2026-12-02; today's II is new, started the same day.)
//
// The layouts change computers and tablets only. Phones always get Layout
// I's arrangement (HomeTop's CompactTop), whatever computers show (Anthony,
// 2026-12-02). So every layout arranges the nine stories Layout I picks
// (planHomeTopForWidths), in any mix of slots, and never shows others: the
// section blocks under the top skip those nine at every width. A layout with
// fewer slots leaves its last-filled of them out on computers (Layout II has
// eight since 2026-12-02: that story shows on phones only).
//
// Slots fill from the newest published stories in every section: the slots
// that show a photo take the newest stories that have one, leads first, and
// the text slots take the newest of the rest. No story is used twice.
//
// The homepage (/) shows Layout I. Its lead is the story pinned in the
// Homepage Layout editor (saved as the layout's `mainArticle`), when it's
// published and has a photo; every other slot fills itself.

/** The layout the homepage shows until editors can pick one */
export const HOME_TOP_DEFAULT_LAYOUT = 'i' satisfies HomeTopLayout

export const HOME_TOP_LAYOUTS = ['i', 'ii'] as const
export type HomeTopLayout = (typeof HOME_TOP_LAYOUTS)[number]

/** The layout whose slots phones arrange, whatever computers show */
export const HOME_TOP_PHONE_LAYOUT = 'i' satisfies HomeTopLayout

export const isHomeTopLayout =(value: unknown): value is HomeTopLayout =>
  typeof value === 'string' && (HOME_TOP_LAYOUTS as readonly string[]).includes(value)

type SlotSpec = {
  id: string
  photo: boolean
  /** A text slot that takes a voice piece (lib/opinionVoice.ts) when its layout's stories include one */
  voice?: boolean
}

export type HomeTopLayoutSpec = {
  /** Roman numeral shown to editors */
  numeral: string
  /** What it's for, one line, for the editor's picker */
  use: string
  /** Story slots in fill order (leads first) */
  slots: SlotSpec[]
}

const slots = (prefix: string, count: number, photo: boolean): SlotSpec[] =>
  Array.from({ length: count }, (_, i) => ({ id: `${prefix}-${i}`, photo }))

export const HOME_TOP_LAYOUT_SPECS: Record<HomeTopLayout, HomeTopLayoutSpec> = {
  i: {
    numeral: 'I',
    use: 'Everyday: the lead in the middle, headline over its photo, two photo stories side by side underneath; two photo stories and a headline on the left; a compact Most Read, two photo stories and a headline on the right',
    slots: [
      { id: 'lead', photo: true },
      ...slots('left', 2, true),
      ...slots('under', 2, true),
      ...slots('right', 2, true),
      { id: 'left-2', photo: false },
      { id: 'right-2', photo: false },
    ],
  },
  ii: {
    numeral: 'II',
    use: 'Big picture: a wide lead photo top left with its headline on it and its deck under it; a voice piece, a photo story and the Get involved ad down the first third; two photo stories over the print edition in the other two; a photo story, Most Read, the newsletter box, a voice piece and a photo story on the right',
    slots: [
      { id: 'lead', photo: true },
      // Voice pieces, set as quotes (2026-12-02): first in the first third
      // under the lead, then under the newsletter box
      { id: 'quote', photo: false, voice: true },
      { id: 'rail-1', photo: false, voice: true },
      // The pair over the print edition, the rail's first, the first
      // third's, the rail's last
      ...slots('pair', 2, true),
      { id: 'rail-0', photo: true },
      { id: 'first-photo', photo: true },
      { id: 'rail-2', photo: true },
      // (The first third's headline over the Get involved ad was removed
      // on 2026-12-02, leaving eight slots)
    ],
  },
}

type Story = { id: number | string; image?: string | null }

/** Slot id → story; a slot nothing could fill is missing */
export type HomeTopPlan<T> = Record<string, T | undefined>

/**
 * Fills a layout's slots from `pool` (newest first). Pinned stories take
 * their slots first. Then voice slots take the newest voice pieces (`isVoice`),
 * photo slots, in the layout's order, take the newest stories with photos,
 * and text slots (and voice slots left empty) take the newest left. A photo
 * slot with no photo story left falls back to the newest story of any kind,
 * so the layout never has a hole while stories remain.
 */
export function planHomeTop<T extends Story>(
  layout: HomeTopLayout,
  pool: T[],
  pins: Partial<Record<string, T>> = {},
  isVoice: (story: T) => boolean = () => false,
): HomeTopPlan<T> {
  const used = new Set<string>()
  const plan: HomeTopPlan<T> = {}
  const spec = HOME_TOP_LAYOUT_SPECS[layout].slots
  for (const slot of spec) {
    const pinned = pins[slot.id]
    if (pinned && !used.has(String(pinned.id))) {
      plan[slot.id] = pinned
      used.add(String(pinned.id))
    }
  }
  const take = (wantPhoto: boolean): T | undefined => {
    const story =
      pool.find((a) => !used.has(String(a.id)) && (!wantPhoto || Boolean(a.image))) ??
      pool.find((a) => !used.has(String(a.id)))
    if (story) used.add(String(story.id))
    return story
  }
  for (const slot of spec) {
    if (!slot.voice || plan[slot.id]) continue
    const story = pool.find((a) => !used.has(String(a.id)) && isVoice(a))
    if (story) {
      plan[slot.id] = story
      used.add(String(story.id))
    }
  }
  for (const slot of spec) if (slot.photo && !plan[slot.id]) plan[slot.id] = take(true)
  for (const slot of spec) if (!slot.photo && !plan[slot.id]) plan[slot.id] = take(false)
  return plan
}

/**
 * The top's plans for computers (`layout`) and phones (always Layout I).
 * Every layout arranges the stories Layout I picks, so the top shows the
 * same stories at every width and the section blocks below skip the same
 * set; a layout needs as many slots as Layout I, in any mix of photo and
 * text slots.
 */
export function planHomeTopForWidths<T extends Story>(
  layout: HomeTopLayout,
  pool: T[],
  pins: Partial<Record<string, T>> = {},
  isVoice?: (story: T) => boolean,
): { plan: HomeTopPlan<T>; phonePlan: HomeTopPlan<T> } {
  const phonePlan = planHomeTop(HOME_TOP_PHONE_LAYOUT, pool, pins)
  if (layout === HOME_TOP_PHONE_LAYOUT) return { plan: phonePlan, phonePlan }
  const chosen = homeTopStoryIds(phonePlan)
  const stories = pool.filter((a) => chosen.has(String(a.id)))
  return { plan: planHomeTop(layout, stories, pins, isVoice), phonePlan }
}

/** Every story a plan shows, for the section blocks below to skip */
export const homeTopStoryIds = <T extends Story>(plan: HomeTopPlan<T>): Set<string> =>
  new Set(Object.values(plan).flatMap((a) => (a ? [String(a.id)] : [])))

/** Stories Most Read lists */
export const MOST_READ_COUNT = 5
