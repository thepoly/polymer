import type { Payload } from 'payload'
import type { Article as ComponentArticle } from '@/components/FrontPage/types'
import { formatArticle } from '@/utils/formatArticle'
import {
  HOME_TOP_LAYOUT_SPECS,
  MOST_READ_COUNT,
  homeTopStoryIds,
  planHomeTop,
  type HomeTopLayout,
  type HomeTopPlan,
} from '@/lib/homeTop'
import { loadCurrentPrintIssue, type PrintIssue } from '@/lib/printIssue'
import { mostReadRanking, mostReadWindow, pickMostRead, type MostReadWindow } from '@/lib/mostRead'

/** Newest stories to fill from: the biggest layout's slots plus Most Read, with room to skip */
const POOL_SIZE = 40

const CARD_SELECT = {
  title: true,
  slug: true,
  subdeck: true,
  featuredImage: true,
  imageCaption: true,
  section: true,
  kicker: true,
  publishedDate: true,
  createdAt: true,
  authors: true,
  writeInAuthors: true,
  isFollytechnic: true,
} as const

export type HomeTopContent = {
  layout: HomeTopLayout
  plan: HomeTopPlan<ComponentArticle>
  /** Empty when the layout doesn't show Most Read */
  mostRead: ComponentArticle[]
  /** True when Most Read fell back to the newest stories (no PostHog data) */
  mostReadIsPlaceholder: boolean
  printIssue: PrintIssue | null
  /** Every story the top's slots show, for the section blocks to skip */
  above: Set<string>
}

/**
 * Everything the homepage's top shows in `layout` (rules in lib/homeTop.ts).
 * `leadId`: the story editors pinned as the lead; used when it's published
 * and has a photo, otherwise the lead fills itself like the other slots.
 */
export async function loadHomeTop(
  payload: Payload,
  layout: HomeTopLayout,
  { leadId }: { leadId?: number | null } = {},
): Promise<HomeTopContent> {
  const period = mostReadWindow()
  const showsMostRead = HOME_TOP_LAYOUT_SPECS[layout].mostRead
  const [recent, pinnedLead, printIssue, ranking] = await Promise.all([
    payload.find({
      collection: 'articles',
      where: { _status: { equals: 'published' } },
      sort: '-publishedDate',
      limit: POOL_SIZE,
      depth: 2,
      select: CARD_SELECT,
    }),
    leadId ? loadPublishedStory(payload, leadId) : null,
    loadCurrentPrintIssue(),
    showsMostRead ? mostReadRanking(period) : null,
  ])
  const pool = recent.docs.flatMap((doc) => {
    const article = formatArticle(doc)
    return article ? [article] : []
  })
  const plan = planHomeTop(layout, pool, pinnedLead?.image ? { lead: pinnedLead } : {})
  const above = homeTopStoryIds(plan)

  const mostRead = ranking && showsMostRead ? await loadMostRead(payload, ranking, period) : []
  // Short of MOST_READ_COUNT (PostHog unset or down, or a quiet week): the
  // newest stories not already in the top or the list fill the rest. The
  // ranked stories may repeat the top; these stand-ins don't.
  const shown = new Set([...above, ...mostRead.map((a) => String(a.id))])
  const fill = pool.filter((a) => !shown.has(String(a.id))).slice(0, MOST_READ_COUNT - mostRead.length)

  return {
    layout,
    plan,
    mostRead: showsMostRead ? [...mostRead, ...fill] : [],
    mostReadIsPlaceholder: mostRead.length === 0,
    printIssue,
    above,
  }
}

async function loadPublishedStory(payload: Payload, id: number): Promise<ComponentArticle | null> {
  const found = await payload.find({
    collection: 'articles',
    where: { and: [{ id: { equals: id } }, { _status: { equals: 'published' } }] },
    limit: 1,
    depth: 2,
    select: CARD_SELECT,
  })
  return found.docs[0] ? formatArticle(found.docs[0]) : null
}

/** The ranked stories that are published and inside the window, minus the top's (rules in lib/mostRead.ts) */
async function loadMostRead(
  payload: Payload,
  ranking: string[],
  period: MostReadWindow,
): Promise<ComponentArticle[]> {
  if (ranking.length === 0) return []
  const found = await payload.find({
    collection: 'articles',
    where: {
      and: [
        { id: { in: ranking.map(Number) } },
        { _status: { equals: 'published' } },
        { publishedDate: { greater_than_equal: period.publishedFrom.toISOString() } },
        { publishedDate: { less_than: period.end.toISOString() } },
      ],
    },
    limit: ranking.length,
    depth: 2,
    select: CARD_SELECT,
  })
  const stories = new Map<string, ComponentArticle>()
  for (const doc of found.docs) {
    const article = formatArticle(doc)
    if (article) stories.set(String(article.id), article)
  }
  return pickMostRead(ranking, stories, MOST_READ_COUNT)
}
