/**
 * The Photos page's URL state (pure; shared by the server view and the
 * browser). Everything lives in the query string, so a filtered view can be
 * linked and the back button works.
 */

export type PhotoTab = 'uploads' | 'archive'
export type PhotoNeed = 'all' | 'credit' | 'caption' | 'unused'
export type PhotoView = 'grid' | 'table'

export type PhotoQuery = {
  tab: PhotoTab
  q: string
  /** 'all', 'me', or a staff member's id. */
  who: 'all' | 'me' | number
  need: PhotoNeed
  page: number
}

export const PHOTOS_PER_PAGE = 60
export const PHOTO_VIEW_COOKIE = 'nr-photos-view'

type Params = Record<string, string | string[] | undefined> | URLSearchParams | undefined | null

function read(params: Params, key: string): string {
  if (!params) return ''
  if (params instanceof URLSearchParams) return params.get(key) ?? ''
  const v = params[key]
  return (Array.isArray(v) ? v[0] : v) ?? ''
}

export function parsePhotoQuery(params: Params): PhotoQuery {
  const tab: PhotoTab = read(params, 'tab') === 'archive' ? 'archive' : 'uploads'
  const whoRaw = read(params, 'who')
  const whoId = /^\d+$/.test(whoRaw) ? Number(whoRaw) : null
  const needRaw = read(params, 'need')
  const need: PhotoNeed = needRaw === 'credit' || needRaw === 'caption' || needRaw === 'unused' ? needRaw : 'all'
  const page = Math.max(1, Math.min(10_000, Number.parseInt(read(params, 'page'), 10) || 1))
  return {
    tab,
    q: read(params, 'q').trim().slice(0, 200),
    who: whoRaw === 'me' ? 'me' : whoId ?? 'all',
    // The old site's photos have no credits, captions or usage to filter on
    need: tab === 'archive' ? 'all' : need,
    page,
  }
}

/** The query string for `query` with `change` applied. Changing anything but the page goes back to page 1. */
export function photoQueryString(query: PhotoQuery, change: Partial<PhotoQuery> = {}): string {
  const next: PhotoQuery = { ...query, ...change }
  if (!('page' in change)) next.page = 1
  const sp = new URLSearchParams()
  if (next.tab !== 'uploads') sp.set('tab', next.tab)
  if (next.q) sp.set('q', next.q)
  if (next.who !== 'all') sp.set('who', String(next.who))
  if (next.need !== 'all' && next.tab === 'uploads') sp.set('need', next.need)
  if (next.page > 1) sp.set('page', String(next.page))
  const s = sp.toString()
  return s ? `?${s}` : ''
}

/** Search words: every one must match somewhere (caption, filename, shoot, photographer…). */
export function searchWords(q: string): string[] {
  return q
    .toLowerCase()
    .split(/\s+/)
    .map((w) => w.replace(/[%_\\]/g, ''))
    .filter(Boolean)
    .slice(0, 8)
}

/** "2.4 MB", "860 KB". */
export function fileSizeText(bytes: number | null | undefined): string {
  if (!bytes || bytes <= 0) return ''
  if (bytes >= 1_000_000) return `${(bytes / 1_000_000).toFixed(bytes >= 10_000_000 ? 0 : 1)} MB`
  return `${Math.max(1, Math.round(bytes / 1000))} KB`
}

/**
 * Runs of photos from the same shoot, in page order, for the grid's group
 * headings. `creditName` is set when everyone in the run has the same credit.
 */
export function groupByShoot<T extends { shoot: string | null; creditName: string | null }>(photos: T[]): { key: string; shoot: string | null; creditName: string | null; photos: T[] }[] {
  const groups: { key: string; shoot: string | null; creditName: string | null; photos: T[] }[] = []
  for (const p of photos) {
    const last = groups[groups.length - 1]
    if (last && last.shoot === p.shoot) {
      last.photos.push(p)
      if (last.creditName !== p.creditName) last.creditName = null
    } else {
      groups.push({ key: `${groups.length}-${p.shoot ?? ''}`, shoot: p.shoot, creditName: p.creditName, photos: [p] })
    }
  }
  return groups
}
