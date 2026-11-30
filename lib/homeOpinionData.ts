import type { Payload } from 'payload'
import type { Article as ComponentArticle } from '@/components/FrontPage/types'
import { formatArticle } from '@/utils/formatArticle'
import { opinionCardSelect } from '@/lib/opinionArticles'
import {
  OPINION_LAYOUT_NAME,
  normalizeOpinionLayout,
  readOpinionLayoutDocument,
  type ChoiceStyle,
} from '@/lib/opinionLayout'
import { planHomeOpinion } from '@/lib/homeOpinion'

/** Newest opinion stories to fill from: enough to find one with a photo after the top and Opinion's Choice take theirs */
const POOL_SIZE = 30

export type HomeOpinionContent = {
  lead: ComponentArticle | null
  leadPhoto: boolean
  stories: ComponentArticle[]
  choice: ComponentArticle[]
  choiceLabel: string
  choiceStyle: ChoiceStyle
}

/**
 * Everything the homepage's Opinion block shows (rules in lib/homeOpinion.ts):
 * the newest opinion stories, less any story `above` (the homepage's top)
 * shows, and the Opinion Layout's Opinion's Choice, which may repeat the top.
 */
export async function loadHomeOpinion(payload: Payload, above: Iterable<number | string>): Promise<HomeOpinionContent> {
  const [layout, recent] = await Promise.all([
    payload
      .find({
        collection: 'opinion-page-layout',
        where: { name: { equals: OPINION_LAYOUT_NAME } },
        limit: 1,
        depth: 0,
        select: { layout: true, editorsChoice1: true, editorsChoice2: true, editorsChoice3: true, editorsChoiceLabel: true },
      })
      .then((res) => readOpinionLayoutDocument(res.docs[0]))
      .catch(() => normalizeOpinionLayout(null)),
    payload.find({
      collection: 'articles',
      where: { and: [{ section: { equals: 'opinion' } }, { _status: { equals: 'published' } }] },
      sort: '-publishedDate',
      limit: POOL_SIZE,
      depth: 1,
      select: opinionCardSelect,
    }),
  ])

  const choiceIds = [...new Set(layout.editorsChoice)].filter((id): id is number => id !== null)
  const choiceDocs = choiceIds.length
    ? await payload.find({
        collection: 'articles',
        where: { and: [{ id: { in: choiceIds } }, { section: { equals: 'opinion' } }, { _status: { equals: 'published' } }] },
        limit: choiceIds.length,
        depth: 1,
        select: opinionCardSelect,
      })
    : { docs: [] }

  const format = (docs: typeof recent.docs) =>
    docs.flatMap((doc) => {
      const article = formatArticle(doc)
      return article ? [article] : []
    })
  const picked = new Map(format(choiceDocs.docs).map((a) => [Number(a.id), a]))
  const plan = planHomeOpinion(
    format(recent.docs),
    layout.editorsChoice.map((id) => (id === null ? null : picked.get(id) ?? null)),
    new Set([...above].map(String)),
  )
  return {
    ...plan,
    choiceLabel: layout.editorsChoiceLabel || 'Opinion’s Choice',
    choiceStyle: layout.editorsChoiceStyle,
  }
}
