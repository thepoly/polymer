import type { Payload } from 'payload'
import type { Article as ComponentArticle } from '@/components/FrontPage/types'
import { formatArticle } from '@/utils/formatArticle'
import { departmentOf, type FeaturesDepartmentKey } from '@/lib/featuresDepartments'
import { FEATURES_POPULATE, FEATURES_STORY_SELECT, normalizeFeaturesLayout } from '@/lib/featuresFront'
import { planHomeFeatures } from '@/lib/homeFeatures'

/**
 * Newest Features stories to plan from. Features runs about 16 stories a
 * year, so this covers more than the year /features draws on.
 */
const POOL_SIZE = 40

export type HomeFeaturesStory = ComponentArticle & { dept: FeaturesDepartmentKey | null }

export type HomeFeaturesContent = {
  cover: HomeFeaturesStory | null
  left: HomeFeaturesStory[]
  right: HomeFeaturesStory[]
}

/**
 * Everything the homepage's Features block shows (rules in
 * lib/homeFeatures.ts): the Features Layout's cover pin and the newest
 * Features stories, less any story `above` (the homepage's top) already shows.
 */
export async function loadHomeFeatures(payload: Payload, above: Iterable<number | string>): Promise<HomeFeaturesContent> {
  const [layoutDoc, recent] = await Promise.all([
    payload
      .find({ collection: 'features-page-layout', limit: 1, depth: 0, select: { layout: true } })
      .then((res) => res.docs[0]?.layout)
      .catch(() => null),
    payload.find({
      collection: 'articles',
      where: { and: [{ section: { equals: 'features' } }, { _status: { equals: 'published' } }] },
      sort: '-publishedDate',
      limit: POOL_SIZE,
      depth: 2,
      select: FEATURES_STORY_SELECT,
      populate: FEATURES_POPULATE,
    }),
  ])
  const stories: HomeFeaturesStory[] = recent.docs.flatMap((doc) => {
    const article = formatArticle(doc)
    return article ? [{ ...article, dept: departmentOf(article.kicker) }] : []
  })
  const byId = new Map(stories.map((s) => [Number(s.id), s]))
  const plan = planHomeFeatures(
    stories.map((s) => ({
      id: Number(s.id),
      publishedAt: s.publishedDate || s.isoDate || null,
      hasPhoto: Boolean(s.image),
      dept: s.dept,
    })),
    normalizeFeaturesLayout(layoutDoc).cover,
    new Set([...above].map(String)),
  )
  const get = (id: number) => byId.get(id) ?? null
  const list = (ids: number[]) => ids.map(get).filter((s): s is HomeFeaturesStory => s !== null)
  return { cover: plan.cover != null ? get(plan.cover) : null, left: list(plan.left), right: list(plan.right) }
}
