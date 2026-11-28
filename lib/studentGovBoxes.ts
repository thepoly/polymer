import type { Payload } from 'payload'
import {
  STUDENT_GOV_BOX_MAX,
  type StudentGovBody,
  type StudentGovLayout,
} from '@/components/News/studentGov'
import type { StudentGovBoxContent, StudentGovSession } from '@/components/News/StudentGovColumn'
import type { TimelinePagesLayout } from '@/components/News/timelinePage'
import { getArticlesById, getStudentGovTimeline } from '@/lib/studentGovTimeline'
import { getStoredTerms } from '@/lib/studentGovTerms'
import { ordinal, resolveTerms, termYearLabel, troyDayKey, updateTermHref } from '@/components/News/studentGovTerms'

/**
 * The Senate and Executive Board boxes, as the News Layout editor set them
 * up: each a pinned article, or the latest timeline entries. Shared by the
 * top of /news and the homepage's News block.
 *
 * A pin that's missing or unpublished falls back to the timeline, and so does
 * one the page already shows elsewhere (`exclude`). Excluded stories are left
 * out of the timeline entries too.
 *
 * `maxEntries` caps the entries a box shows. `minEntries` caps how many it
 * always shows (the editor's count, 2 or 3); the rest only appear when the
 * column has room (BalanceColumns).
 */
export async function getStudentGovBoxes(
  payload: Payload,
  {
    layout,
    timelinePages,
    exclude = new Set(),
    maxEntries = STUDENT_GOV_BOX_MAX,
    minEntries = STUDENT_GOV_BOX_MAX,
  }: {
    layout: StudentGovLayout
    timelinePages: TimelinePagesLayout
    exclude?: ReadonlySet<number | string>
    maxEntries?: number
    minEntries?: number
  },
): Promise<StudentGovBoxContent[]> {
  const pinnedIds = layout.order
    .map((body) => layout[body])
    .filter((box) => box.mode === 'article' && box.article !== null)
    .map((box) => box.article as number)
  const [pinned, storedTerms] = await Promise.all([
    getArticlesById(payload, pinnedIds),
    getStoredTerms(payload),
  ])
  const now = new Date()
  const today = troyDayKey(now)
  // The term in session: the newest that has started
  const sessionOf = (body: StudentGovBody, entryDates: string[]): StudentGovSession | null => {
    const term = resolveTerms(storedTerms, body, entryDates, now)
      .filter((t) => t.startsOn <= today)
      .at(-1)
    if (!term) return null
    return {
      kicker: body === 'senate' && term.number !== null ? `The ${ordinal(term.number)}` : 'Rensselaer Union',
      year: termYearLabel(term.startYear),
    }
  }
  return Promise.all(
    layout.order.map(async (body): Promise<StudentGovBoxContent> => {
      const box = layout[body]
      const article = box.mode === 'article' && box.article !== null ? pinned.get(box.article) : undefined
      if (article && !exclude.has(article.id)) return { body, kind: 'article', article, session: sessionOf(body, []) }
      const { hidden, included } = timelinePages[body]
      // Enough extra to still have `maxEntries` once excluded stories are dropped
      const timeline = (await getStudentGovTimeline(payload, body, maxEntries + exclude.size, { hidden: new Set(hidden), included }))
        .filter((item) => item.kind !== 'article' || !exclude.has(item.article.id))
        .slice(0, maxEntries)
      const terms = resolveTerms(storedTerms, body, timeline.map((item) => item.date), now)
      const items = timeline.map((item) => item.kind === 'update'
        ? { ...item, href: updateTermHref(terms, item.date, item.id, now) }
        : item)
      return {
        body,
        kind: 'timeline',
        items,
        min: Math.min(box.count, minEntries),
        session: sessionOf(body, items.map((item) => item.date)),
      }
    }),
  )
}
