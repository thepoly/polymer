/**
 * The newsroom Articles page's URL state (pure; shared by the server view and
 * the browser). Everything lives in the query string, so a filtered view can
 * be linked and the back button works.
 */

/** Draft: never published. Changed: published, with a newer draft saved. */
export type ArticleStatus = 'draft' | 'changed' | 'published'
export type ArticleStatusFilter = 'all' | ArticleStatus
export type ArticleSection = 'news' | 'features' | 'opinion' | 'sports'
export type ArticleSort = 'edited' | 'published'

export type ArticleQuery = {
  status: ArticleStatusFilter
  section: 'all' | ArticleSection
  /** Stories with the viewer in the byline, or last saved by them. */
  mine: boolean
  q: string
  sort: ArticleSort
  page: number
}

export const ARTICLES_PER_PAGE = 50
export const ARTICLE_SECTIONS: ArticleSection[] = ['news', 'features', 'opinion', 'sports']

type Params = Record<string, string | string[] | undefined> | URLSearchParams | undefined | null

function read(params: Params, key: string): string {
  if (!params) return ''
  if (params instanceof URLSearchParams) return params.get(key) ?? ''
  const v = params[key]
  return (Array.isArray(v) ? v[0] : v) ?? ''
}

export function parseArticleQuery(params: Params): ArticleQuery {
  const status = read(params, 'status')
  const section = read(params, 'section')
  return {
    status: status === 'draft' || status === 'changed' || status === 'published' ? status : 'all',
    section: (ARTICLE_SECTIONS as string[]).includes(section) ? (section as ArticleSection) : 'all',
    mine: read(params, 'mine') === '1',
    q: read(params, 'q').trim().slice(0, 300),
    // Not `sort`: Payload reads that one for its own list query
    sort: read(params, 'by') === 'published' ? 'published' : 'edited',
    page: Math.max(1, Math.min(10_000, Number.parseInt(read(params, 'page'), 10) || 1)),
  }
}

/** The query string for `query` with `change` applied. Changing anything but the page goes back to page 1. */
export function articleQueryString(query: ArticleQuery, change: Partial<ArticleQuery> = {}): string {
  const next: ArticleQuery = { ...query, ...change }
  if (!('page' in change)) next.page = 1
  const sp = new URLSearchParams()
  if (next.status !== 'all') sp.set('status', next.status)
  if (next.section !== 'all') sp.set('section', next.section)
  if (next.mine) sp.set('mine', '1')
  if (next.q) sp.set('q', next.q)
  if (next.sort !== 'edited') sp.set('by', next.sort)
  if (next.page > 1) sp.set('page', String(next.page))
  const s = sp.toString()
  return s ? `?${s}` : ''
}

/** "Anthony S." from Anthony Santiago. */
export function shortName(firstName: string | null | undefined, lastName: string | null | undefined): string {
  const first = (firstName ?? '').trim()
  const last = (lastName ?? '').trim()
  if (!first) return last
  return last ? `${first} ${last.charAt(0)}.` : first
}
