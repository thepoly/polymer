// The homepage's top: its layouts and how their story slots fill. Layout I
// is the only one now; the old II to IV and the zodiac skeletons were removed
// on 2026-12-02, and a new Layout II is to be designed. The dev server's
// corner switcher (components/FrontPage/top/TempLayoutPicker.tsx) lists
// every layout here.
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

export const HOME_TOP_LAYOUTS = ['i'] as const
export type HomeTopLayout = (typeof HOME_TOP_LAYOUTS)[number]

export const isHomeTopLayout = (value: unknown): value is HomeTopLayout =>
  typeof value === 'string' && (HOME_TOP_LAYOUTS as readonly string[]).includes(value)

type SlotSpec = { id: string; photo: boolean }

export type HomeTopLayoutSpec = {
  /** Roman numeral shown to editors */
  numeral: string
  /** What it's for, one line, for the editor's picker */
  use: string
  /** Story slots in fill order (leads first) */
  slots: SlotSpec[]
  /** Whether it shows Most Read */
  mostRead: boolean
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
    mostRead: true,
  },
}

type Story = { id: number | string; image?: string | null }

/** Slot id → story; a slot nothing could fill is missing */
export type HomeTopPlan<T> = Record<string, T | undefined>

/**
 * Fills a layout's slots from `pool` (newest first). Pinned stories take
 * their slots first. Then photo slots, in the layout's order, take the newest
 * stories with photos, and text slots take the newest left. A photo slot with
 * no photo story left falls back to the newest story of any kind, so the
 * layout never has a hole while stories remain.
 */
export function planHomeTop<T extends Story>(
  layout: HomeTopLayout,
  pool: T[],
  pins: Partial<Record<string, T>> = {},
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
  for (const slot of spec) if (slot.photo && !plan[slot.id]) plan[slot.id] = take(true)
  for (const slot of spec) if (!slot.photo && !plan[slot.id]) plan[slot.id] = take(false)
  return plan
}

/** Every story a plan shows, for the section blocks below to skip */
export const homeTopStoryIds = <T extends Story>(plan: HomeTopPlan<T>): Set<string> =>
  new Set(Object.values(plan).flatMap((a) => (a ? [String(a.id)] : [])))

/** Stories Most Read lists */
export const MOST_READ_COUNT = 5
