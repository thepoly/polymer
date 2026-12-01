import type { Payload } from 'payload'
import { extractTextFromLexical, formatArticle } from '@/utils/formatArticle'
import { collectPages } from './collectPages'
import type { Article as ComponentArticle } from '@/components/FrontPage/types'
import { STUDENT_GOV, matchesKicker, type StudentGovBody, type TimelineItem } from '@/components/News/studentGov'
import { entryKey } from '@/components/News/timelinePage'
import { dropDuplicateStories, troyDayKey } from '@/components/News/studentGovTerms'

export const ARTICLE_SELECT = {
  title: true,
  slug: true,
  subdeck: true,
  featuredImage: true,
  section: true,
  kicker: true,
  publishedDate: true,
  createdAt: true,
  authors: true,
  writeInAuthors: true,
  isFollytechnic: true,
} as const

/** Rank and deduplicate before loading images and authors for visible stories. */
export const ARTICLE_CANDIDATE_SELECT = {
  title: true, slug: true, kicker: true, featuredImage: true, publishedDate: true, createdAt: true,
} as const

/**
 * Newest-first timeline for the Student Senate or Executive Board: published
 * news articles whose kicker matches the body in any capitalisation, the
 * articles added from the archive finder (`included`, any kicker or
 * section), and the body's updates (collection `student-gov-updates`).
 */
export async function getStudentGovTimeline(
  payload: Payload,
  body: StudentGovBody,
  limit: number | null,
  options: TimelineOptions = {},
): Promise<TimelineItem[]> {
  return hydrateTimeline(payload, await getStudentGovTimelineEntries(payload, body, limit, options))
}

type TimelineOptions = {
  /** `entryKey`s hidden in the page editor; left out of the result */
  hidden?: ReadonlySet<string>
  /** Article ids added from the archive in the page editor */
  included?: readonly number[]
}

/** A timeline entry before its story is loaded: an article's id and date, or a whole update */
export type TimelineEntry = Awaited<ReturnType<typeof getStudentGovTimelineEntries>>[number]

/**
 * The timeline's entries in order (getStudentGovTimeline's rules), with
 * articles as ids and dates only: a timeline page shows one term's stories
 * but needs every entry's date for its terms and their counts, so it loads
 * only the viewed term's stories (hydrateTimeline). Every entry is a
 * published article with a slug, so each one loads.
 */
export async function getStudentGovTimelineEntries(
  payload: Payload,
  body: StudentGovBody,
  limit: number | null,
  { hidden = new Set(), included = [] }: TimelineOptions = {},
) {
  const meta = STUDENT_GOV[body]
  // The timeline pages (no limit) scan the lightweight candidates to EOF:
  // neither false-positive kickers nor duplicate archive copies may consume a
  // visible slot or erase older terms. The boxes (a limit) need only the
  // newest few, so they stop once there are enough, with room for hidden
  // entries, and the day they end on is finished (see newestMatching). Only
  // the newest updates can reach a box either, so they stop at the same count.
  const enough = limit === null ? Infinity : limit + hidden.size + 1
  const updatePageSize = Number.isFinite(enough) ? enough : 500
  const [articles, extra, updates] = await Promise.all([
    newestMatching((page, pageSize) => payload.find({
      collection: 'articles',
      where: {
        and: [
          { section: { equals: 'news' } },
          { _status: { equals: 'published' } },
          { or: meta.kickerQuery.map((word) => ({ kicker: { like: word } })) },
        ],
      },
      sort: ['-publishedDate', '-id'],
      limit: pageSize,
      page,
      depth: 0,
      select: ARTICLE_CANDIDATE_SELECT,
    }), (doc) => matchesKicker(body, doc.kicker), enough),
    included.length > 0
      ? collectPages((page) => payload.find({
          collection: 'articles',
          where: { and: [{ id: { in: [...included] } }, { _status: { equals: 'published' } }] },
          limit: 500,
          page,
          sort: 'id',
          depth: 0,
          select: ARTICLE_CANDIDATE_SELECT,
        }))
      : Promise.resolve([]),
    collectPages((page) => payload.find({
        collection: 'student-gov-updates',
        where: { body: { equals: body } },
        sort: ['-date', '-id'],
        limit: updatePageSize,
        page,
        depth: 0,
        select: { title: true, blurb: true, date: true },
      }), undefined, enough)
      // Table may not exist yet (before the migration runs)
      .catch(() => []),
  ])

  const seen = new Set<number>()
  const candidates = [...articles, ...extra].filter((doc) => {
    if (seen.has(doc.id) || !doc.slug) return false
    seen.add(doc.id)
    return true
  })
  const stories = dropDuplicateStories(candidates, (doc) => ({
    id: doc.id, title: extractTextFromLexical(doc.title),
    date: doc.publishedDate || doc.createdAt, hasImage: Boolean(doc.featuredImage),
  }))
  return [
    ...stories.map(doc => ({ kind: 'article' as const, id: doc.id, date: doc.publishedDate || doc.createdAt })),
    ...updates.map(doc => ({ kind: 'update' as const, ...doc })),
  ].filter((item) => !hidden.has(entryKey(item.kind, item.id)))
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, limit ?? undefined)
}

/** Timeline entries with their stories loaded (authors, photos); an article that no longer loads is left out */
export async function hydrateTimeline(payload: Payload, entries: TimelineEntry[]): Promise<TimelineItem[]> {
  const hydrated = await getArticlesById(payload, entries.filter(item => item.kind === 'article').map(item => item.id))
  return entries.flatMap((item): TimelineItem[] => {
    if (item.kind === 'update') return [item]
    const article = hydrated.get(item.id)
    return article ? [{ ...item, article }] : []
  })
}

/**
 * Newest-first candidates `accept` takes, read a page at a time: all of them
 * when `enough` is Infinity, else until `enough` are found and the day the
 * last of those falls on is finished. Copies of one story share their day
 * (`storyKey`), and which copy dropDuplicateStories keeps depends on all of
 * them, so a day is never cut in half. Before 2026-12-01 the boxes read
 * every candidate (about 250 per body) to show three.
 */
export async function newestMatching<T extends { publishedDate?: string | null; createdAt: string }>(
  fetchPage: (page: number, pageSize: number) => Promise<{ docs: T[]; hasNextPage?: boolean }>,
  accept: (doc: T) => boolean,
  enough: number,
): Promise<T[]> {
  // A box needs about four, so a page of ten (or twice what's needed) rarely
  // needs a second; the timeline pages read everything in big pages
  const pageSize = Number.isFinite(enough) ? Math.max(10, enough * 2) : 500
  const docs: T[] = []
  let lastDay: string | null = null
  for (let page = 1; ; page += 1) {
    const result = await fetchPage(page, pageSize)
    for (const doc of result.docs) {
      const day = troyDayKey(doc.publishedDate || doc.createdAt)
      if (lastDay !== null && day !== lastDay) return docs
      if (!accept(doc)) continue
      docs.push(doc)
      if (docs.length === enough) lastDay = day
    }
    if (!result.hasNextPage || result.docs.length === 0) return docs
  }
}

/** Published articles by id (for pinned boxes), keyed by id */
export async function getArticlesById(
  payload: Payload,
  ids: number[],
): Promise<Map<number, ComponentArticle>> {
  if (ids.length === 0) return new Map()
  const response = await collectPages((page) => payload.find({
    collection: 'articles',
    where: {
      and: [{ id: { in: ids } }, { _status: { equals: 'published' } }],
    },
    limit: 500,
    page,
    sort: 'id',
    depth: 1,
    select: ARTICLE_SELECT,
  }))
  const map = new Map<number, ComponentArticle>()
  for (const doc of response) {
    const article = formatArticle(doc)
    if (article) map.set(doc.id, article)
  }
  return map
}
