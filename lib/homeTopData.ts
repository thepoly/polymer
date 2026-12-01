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
import { departmentOf } from '@/lib/featuresDepartments'
import { getInvolvedPage } from '@/lib/getInvolvedPage'
import { pitchPhotoOf, pitchPositionVars, type PitchPhoto } from '@/lib/pitchPhoto'
import { NO_HOME_NEWSLETTER, type HomeNewsletterSetting } from '@/lib/homeNewsletter'

/** Newest stories to fill from: the biggest layout's slots plus Most Read, with room to skip */
const POOL_SIZE = 40
/** Newest photo stories to look through for the band's highlight, with room to skip the top's */
const PHOTO_STORY_POOL = 8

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
  /** The band under the top: the newest Features photo story with a photo that the top doesn't show */
  photoStory: ComponentArticle | null
  /** The newsletter box's pinned photo: the editors' pick (lib/homeNewsletter.ts), else the Get involved page's photo at that page's positions */
  newsletterPhoto: PitchPhoto | null
  /** Every story the top's slots and the band show, for the section blocks to skip */
  above: Set<string>
}

/**
 * Everything the homepage's top shows in `layout` (rules in lib/homeTop.ts).
 * `leadId`: the story editors pinned as the lead; used when it's published
 * and has a photo, otherwise the lead fills itself like the other slots.
 * `newsletter`: the newsletter box's photo pick, from the layout's `sectionLayouts`.
 */
export async function loadHomeTop(
  payload: Payload,
  layout: HomeTopLayout,
  { leadId, newsletter = NO_HOME_NEWSLETTER }: { leadId?: number | null; newsletter?: HomeNewsletterSetting } = {},
): Promise<HomeTopContent> {
  const period = mostReadWindow()
  const showsMostRead = HOME_TOP_LAYOUT_SPECS[layout].mostRead
  const [recent, pinnedLead, printIssue, ranking, photoStories, newsletterPhoto] = await Promise.all([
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
    // Photo stories are Features stories whose kicker says so ("Photo Short
    // Story"): `like` narrows the query, departmentOf decides, as on /features
    payload.find({
      collection: 'articles',
      where: {
        and: [
          { _status: { equals: 'published' } },
          { section: { equals: 'features' } },
          { kicker: { like: 'photo' } },
        ],
      },
      sort: '-publishedDate',
      limit: PHOTO_STORY_POOL,
      depth: 2,
      select: CARD_SELECT,
    }),
    loadNewsletterPhoto(payload, newsletter),
  ])
  const formatAll = (docs: typeof recent.docs) =>
    docs.flatMap((doc) => {
      const article = formatArticle(doc)
      return article ? [article] : []
    })
  const pool = formatAll(recent.docs)
  const plan = planHomeTop(layout, pool, pinnedLead?.image ? { lead: pinnedLead } : {})
  const above = homeTopStoryIds(plan)
  const photoStory =
    formatAll(photoStories.docs).find(
      (a) => a.image && departmentOf(a.kicker) === 'photo' && !above.has(String(a.id)),
    ) ?? null
  if (photoStory) above.add(String(photoStory.id))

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
    photoStory,
    newsletterPhoto,
    above,
  }
}

/**
 * The newsletter box's photo: the editors' pick at its per-screen positions;
 * with none picked (or the picked one deleted from Media), the Get involved
 * page's photo at that page's positions.
 */
async function loadNewsletterPhoto(payload: Payload, setting: HomeNewsletterSetting): Promise<PitchPhoto | null> {
  if (setting.photo != null) {
    const picked = await payload.findByID({ collection: 'media', id: setting.photo, depth: 1 }).catch(() => null)
    const photo = pitchPhotoOf(picked, setting.positions)
    if (photo) return photo
  }
  const { photo, positions } = await getInvolvedPage()
  return {
    src: photo.src,
    width: photo.width,
    height: photo.height,
    credit: photo.credit,
    vars: pitchPositionVars(positions),
    maxZoom: Math.max(1, positions.mobile.zoom, positions.tablet.zoom, positions.desktop.zoom),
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
