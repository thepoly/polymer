import { revalidatePath } from 'next/cache'
import { getArticleUrl } from '@/utils/getArticleUrl'

/**
 * Publishing and unpublishing show on the site at once, instead of when each
 * page's minute of caching runs out.
 *
 * `goneCache` is middleware.ts's memory of which article addresses answer 410.
 * Middleware and Payload's hooks are built into separate bundles of the same
 * process, so the one copy they share lives on globalThis.
 */
type GoneEntry = { gone: boolean; expiresAt: number }
const shared = globalThis as typeof globalThis & { __polyGoneCache?: Map<string, GoneEntry> }
export const goneCache = (shared.__polyGoneCache ??= new Map<string, GoneEntry>())
export const goneKey = (section: string, slug: string) => `${section}:${slug}`

type ArticleLike = { section?: string | null; slug?: string | null; publishedDate?: string | null; createdAt?: string }

/** Forgets every cached page an article is on, as it is and as it was. */
export function refreshArticle(...versions: (ArticleLike | null | undefined)[]) {
  const paths = new Set(['/', '/archive', '/feed', '/sitemap-news.xml'])
  for (const article of versions) {
    if (!article?.section || !article.slug) continue
    goneCache.delete(goneKey(article.section, article.slug))
    paths.add(`/${article.section}`)
    const url = getArticleUrl({ ...article, section: article.section })
    if (url !== '#') paths.add(url)
  }
  try {
    for (const path of paths) revalidatePath(path)
    // Listings an article can be in, by route rather than one address at a time.
    for (const route of ['/staff/[slug]', '/news/more-in-news', '/features/archive', '/opinion/editorials', '/opinion/more-in-opinion', '/opinion/other', '/sports/all']) revalidatePath(route, 'page')
  } catch {
    // Scripts change articles outside a request, where there is nothing cached to forget.
  }
}
