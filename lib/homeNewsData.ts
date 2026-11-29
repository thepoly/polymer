import type { Payload } from 'payload'
import type { Article as ComponentArticle } from '@/components/FrontPage/types'
import type { StudentGovBoxContent } from '@/components/News/StudentGovColumn'
import { normalizeStudentGovLayout } from '@/components/News/studentGov'
import { normalizeTimelinePages } from '@/components/News/timelinePage'
import { formatArticle } from '@/utils/formatArticle'
import { ARTICLE_SELECT, getArticlesById } from '@/lib/studentGovTimeline'
import { getStudentGovBoxes } from '@/lib/studentGovBoxes'
import {
  HOME_NEWS_GOV_ENTRIES,
  planHomeNews,
  resolveHomeNewsPins,
  type HomeNewsPins,
  type HomeNewsStory,
} from '@/lib/homeNews'

/** Newest News stories considered for the automatic slots; plenty for a lead, two stories and what the top takes */
const POOL_SIZE = 40

export type HomeNewsContent = {
  lead: ComponentArticle | null
  cards: ComponentArticle[]
  boxes: StudentGovBoxContent[]
}

const storyOf = (article: ComponentArticle): HomeNewsStory => ({
  id: Number(article.id),
  section: article.section,
  publishedAt: article.publishedDate ?? null,
  hasPhoto: Boolean(article.image),
})

/**
 * Everything the homepage's News block shows (see lib/homeNews.ts for the
 * rules). `above` is every story the page shows higher up, so nothing
 * appears twice. The Student Government boxes follow the News Layout editor
 * (order, pinned article or timeline), at most two entries each, or the
 * box's one pinned article.
 */
export async function loadHomeNews(
  payload: Payload,
  { pins, above: shownAbove }: { pins: HomeNewsPins; above: Iterable<number | string> },
): Promise<HomeNewsContent> {
  // Ids arrive as strings or numbers depending on the caller; the stories here use numbers
  const above = new Set<number>([...shownAbove].map(Number).filter(Number.isFinite))
  const pinIds = [pins.lead, ...pins.cards].filter((id): id is number => id !== null)
  const [recent, pinned, newsLayout] = await Promise.all([
    payload.find({
      collection: 'articles',
      where: { and: [{ section: { equals: 'news' } }, { _status: { equals: 'published' } }] },
      sort: '-publishedDate',
      limit: POOL_SIZE,
      depth: 1,
      select: ARTICLE_SELECT,
    }),
    getArticlesById(payload, pinIds),
    payload
      .find({ collection: 'news-page-layout', limit: 1, depth: 0, select: { layout: true } })
      .then((res) => res.docs[0]?.layout as Record<string, unknown> | null | undefined)
      .catch(() => null),
  ])

  const articles = new Map<number, ComponentArticle>()
  for (const doc of recent.docs) {
    const article = formatArticle(doc)
    if (article) articles.set(doc.id, article)
  }
  for (const [id, article] of pinned) articles.set(id, article)
  const pool = [...articles.values()].map(storyOf)
  // The newest News story: pins are measured from it, not from today, so they
  // don't all lapse over a break when nothing new comes out
  const newest = recent.docs[0]?.publishedDate
  const anchor = newest ? Date.parse(newest) || 0 : 0
  const byId = new Map(pool.map((s) => [s.id, s]))

  // Pins claim their stories first, so the Student Government boxes skip them
  const honoured = resolveHomeNewsPins(pins, byId, anchor, above)
  const claimed = new Set<number | string>(above)
  for (const id of [honoured.lead, ...honoured.cards]) if (id !== null) claimed.add(id)

  let boxes: StudentGovBoxContent[] = []
  try {
    boxes = await getStudentGovBoxes(payload, {
      layout: normalizeStudentGovLayout(newsLayout?.studentGov),
      timelinePages: normalizeTimelinePages(newsLayout?.timelinePages),
      exclude: claimed,
      maxEntries: HOME_NEWS_GOV_ENTRIES,
      minEntries: HOME_NEWS_GOV_ENTRIES,
    })
  } catch {
    // Leave the column out rather than failing the homepage
  }
  const inBoxes = new Set<number | string>()
  for (const box of boxes) {
    if (box.kind === 'article') inBoxes.add(box.article.id)
    else for (const item of box.items) if (item.kind === 'article') inBoxes.add(item.article.id)
  }

  const plan = planHomeNews(pool, pins, { anchor, above, exclude: inBoxes })
  const get = (id: number | null) => (id !== null ? articles.get(id) ?? null : null)
  return {
    lead: get(plan.lead),
    cards: plan.cards.map(get).filter((a): a is ComponentArticle => a !== null),
    boxes,
  }
}
