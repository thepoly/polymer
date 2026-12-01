// The homepage's top: the layouts editors choose between (I to IV) and how
// their story slots fill. Every layout has the same right-hand rail (Most
// Read), and the same band under it (Get Involved, the newest photo story,
// the newsletter); what changes is how the stories above are arranged.
//
// Slots fill from the newest published stories in every section: the slots
// that show a photo take the newest stories that have one, leads first, and
// the text slots take the newest of the rest. No story is used twice.
//
// The homepage (/) shows Layout I. Its lead is the one editors pin in the
// Homepage Layout editor today (the old top's main story), when that story
// is published and has a photo; every other slot fills itself. A picker for
// the layout and pins for the other slots come later.

/** The layout the homepage shows until editors can pick one */
export const HOME_TOP_DEFAULT_LAYOUT = 'i' satisfies HomeTopLayout

export const HOME_TOP_LAYOUTS = ['i', 'ii', 'iii', 'iv'] as const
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
  ii: {
    numeral: 'II',
    use: 'Photo day: one lead with its photo, two photo stories under it, three headlines in the rail',
    slots: [{ id: 'lead', photo: true }, ...slots('pair', 2, true), ...slots('rail', 3, false)],
    mostRead: true,
  },
  iii: {
    numeral: 'III',
    use: 'Two big stories: two leads side by side, three headlines under them, two more in the rail',
    slots: [{ id: 'lead', photo: true }, { id: 'lead-2', photo: true }, ...slots('row', 3, false), ...slots('rail', 2, false)],
    mostRead: true,
  },
  iv: {
    numeral: 'IV',
    use: 'One huge story: the lead across the page, three photo stories under it, each with a headline beneath',
    slots: [{ id: 'lead', photo: true }, ...slots('row', 3, true), ...slots('under', 3, false)],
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
