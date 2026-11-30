// The homepage's Opinion block: which stories fill it. The lead (left, with
// its photo) is always the newest opinion story that has a photo; the two
// stories beside it are the newest of the rest, photo or not. Opinion's
// Choice is the Opinion Layout editor's picks, kept out of the lead and the
// stories. /opinion's column pins and photo switches don't apply here. A
// story the homepage's top already shows is skipped and the next newest
// takes its place. Opinion's Choice picks show even when the top shows them
// too (the editors chose them; Most Read may repeat the top the same way).
// If no story in the pool has a photo, the newest leads without one.

/** Stories the block shows beside the lead */
export const HOME_OPINION_STORIES = 2

type Story = { id: number | string; image?: string | null }

export type HomeOpinionPlan<T> = {
  /** The newest story with a photo (or the newest, if none has one) */
  lead: T | null
  /** Whether the lead shows its photo */
  leadPhoto: boolean
  /** The next newest stories after the lead */
  stories: T[]
  /** Opinion's Choice, in the editors' order */
  choice: T[]
}

/**
 * `articles` is the newest opinion stories, newest first; `choicePicks` the
 * Opinion Layout's Opinion's Choice picks in order (published opinion
 * stories only, null for an empty or missing pick); `above` every story the
 * homepage's top shows.
 */
export function planHomeOpinion<T extends Story>(
  articles: T[],
  choicePicks: (T | null)[],
  above: ReadonlySet<string>,
): HomeOpinionPlan<T> {
  const shownAbove = (a: T) => above.has(String(a.id))
  // Picks may repeat the top
  const choice = choicePicks.filter((a): a is T => a !== null)
  const inChoice = new Set(choice.map((a) => String(a.id)))
  const pool = articles.filter((a) => !shownAbove(a) && !inChoice.has(String(a.id)))
  const lead = pool.find((a) => Boolean(a.image)) ?? pool[0] ?? null
  return {
    lead,
    leadPhoto: Boolean(lead?.image),
    stories: pool.filter((a) => a !== lead).slice(0, HOME_OPINION_STORIES),
    choice,
  }
}
