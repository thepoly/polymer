import { NextResponse } from 'next/server'
import { getPayload, type Where } from 'payload'

import configPromise from '@payload-config'
import { NEWSROOM } from '@/components/Newsroom/routes'
import { cleanQuery, SEARCH_MIN_CHARS, slugFromQuery, type SearchGroup, type SearchItem, type SearchResponse } from '@/lib/newsroomSearch'
import { photoLabel } from '@/lib/photoText'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const NO_STORE = { 'Cache-Control': 'no-store' }

const SECTION_NAMES: Record<string, string> = { news: 'News', features: 'Features', opinion: 'Opinion', sports: 'Sports' }

/**
 * The newsroom search palette's server half (lib/newsroomSearch.ts).
 * Signed-in staff only, and every query runs with the person's own access
 * rules, so nobody finds what they couldn't open from the sidebar.
 *
 * `?q=` shorter than SEARCH_MIN_CHARS returns the recently edited articles.
 * Otherwise: articles (headline, or the slug of a pasted article URL), live
 * articles, people, photos, submissions and short links. Each collection is
 * searched on its own; one that fails or is off limits is left out.
 */
export async function GET(request: Request) {
  const payload = await getPayload({ config: configPromise })
  const { user } = await payload.auth({ headers: request.headers })
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE })

  const q = cleanQuery(new URL(request.url).searchParams.get('q'))
  const as = { user, overrideAccess: false, depth: 0 } as const

  if (q.length < SEARCH_MIN_CHARS) {
    const recent = await payload
      .find({ ...as, collection: 'articles', draft: true, limit: 6, sort: '-updatedAt', select: { plainTitle: true, section: true, _status: true } })
      .then((r) => r.docs.map(articleItem))
      .catch(() => [])
    return respond(recent.length ? [{ label: 'Recently edited', items: recent }] : [])
  }

  const slug = slugFromQuery(q)
  const articleWhere: Where = slug ? { slug: { equals: slug } } : { plainTitle: { contains: q } }

  const searches: Promise<SearchGroup>[] = [
    payload
      .find({ ...as, collection: 'articles', draft: true, limit: 8, sort: '-updatedAt', where: articleWhere, select: { plainTitle: true, section: true, _status: true } })
      .then((r) => ({ label: 'Articles', items: r.docs.map(articleItem) })),
    payload
      .find({ ...as, collection: 'live-articles', draft: true, limit: 3, sort: '-updatedAt', where: { plainTitle: { contains: q } }, select: { plainTitle: true } })
      .then((r) => ({
        label: 'Live',
        items: r.docs.map((d) => ({ label: d.plainTitle || 'Untitled live blog', href: `${NEWSROOM}/collections/live-articles/${d.id}`, icon: 'live' })),
      })),
    payload
      .find({
        ...as,
        collection: 'users',
        limit: 4,
        where: { or: [{ firstName: { contains: q } }, { lastName: { contains: q } }, { email: { contains: q } }, ...fullName(q)] },
        select: { firstName: true, lastName: true, email: true },
      })
      .then((r) => ({
        label: 'People',
        items: r.docs.map((d) => ({
          label: [d.firstName, d.lastName].filter(Boolean).join(' ') || d.email,
          hint: d.email,
          href: `${NEWSROOM}/collections/users/${d.id}`,
          icon: 'people',
        })),
      })),
    payload
      .find({
        ...as,
        collection: 'media',
        limit: 4,
        sort: '-createdAt',
        where: { or: [{ caption: { contains: q } }, { shoot: { contains: q } }, { title: { contains: q } }, { alt: { contains: q } }, { filename: { contains: q } }] },
        select: { caption: true, description: true, title: true, alt: true, filename: true },
      })
      .then((r) => ({
        label: 'Photos',
        items: r.docs.map((d) => ({ label: photoLabel(d) || `Photo ${d.id}`, hint: d.filename ?? undefined, href: `${NEWSROOM}/collections/media/${d.id}`, icon: 'photo' })),
      })),
    payload
      .find({
        ...as,
        collection: 'submissions',
        limit: 3,
        sort: '-createdAt',
        where: { or: [{ title: { contains: q } }, { authorName: { contains: q } }] },
        select: { title: true, authorName: true },
      })
      .then((r) => ({
        label: 'Submissions',
        items: r.docs.map((d) => ({ label: d.title || 'Untitled submission', hint: d.authorName ?? undefined, href: `${NEWSROOM}/collections/submissions/${d.id}`, icon: 'inbox' })),
      })),
    payload
      .find({ ...as, collection: 'redirects', limit: 3, where: { or: [{ path: { contains: q } }, { destination: { contains: q } }] }, select: { path: true, destination: true } })
      .then((r) => ({
        label: 'Short links',
        items: r.docs.map((d) => ({ label: `/${String(d.path ?? '').replace(/^\//, '')}`, hint: d.destination ?? undefined, href: `${NEWSROOM}/collections/redirects/${d.id}`, icon: 'link' })),
      })),
  ]

  const settled = await Promise.allSettled(searches)
  return respond(settled.flatMap((s) => (s.status === 'fulfilled' && s.value.items.length ? [s.value] : [])))
}

function respond(groups: SearchGroup[]) {
  const body: SearchResponse = { groups }
  return NextResponse.json(body, { headers: NO_STORE })
}

function articleItem(d: { id: number | string; plainTitle?: string | null; section?: string | null; _status?: string | null }): SearchItem {
  return {
    label: d.plainTitle || 'Untitled',
    hint: (d.section && SECTION_NAMES[d.section]) || undefined,
    href: `${NEWSROOM}/collections/articles/${d.id}`,
    icon: 'doc',
    published: d._status === 'published',
  }
}

/** "Maya Chen" finds first name Maya and last name Chen. */
function fullName(q: string): Where[] {
  const [first, ...rest] = q.split(' ')
  if (!rest.length) return []
  return [{ and: [{ firstName: { contains: first } }, { lastName: { contains: rest.join(' ') } }] }]
}
