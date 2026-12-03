import configPromise from '@payload-config'
import Image from 'next/image'
import Link from 'next/link'
import { headers } from 'next/headers'
import { getPayload } from 'payload'
import React, { Suspense } from 'react'
import { VersionSplash } from '@/components/Dashboard/VersionSplash'
import { APP_VERSION, getReleaseNotes, getVersionName } from '@/lib/version'
import type { Article, JobTitle, Media, User } from '@/payload-types'
import { Icon } from '../Icon'
import { roleLabel, sectionName } from '../roles'
import { StatusIcon } from '../StatusIcon'
import { SearchField } from './SearchField'

const VERSION_COLORS = ['#3b6fd8', '#2e9d5b', '#c98208', '#d6001c', '#7c5bd6', '#0891b2', '#94949a', '#db2777']

type SearchParams = { [key: string]: string | string[] | undefined }

/**
 * The newsroom landing page (Payload's dashboard view). Same content as the
 * old dashboard: greeting and role, live search across articles and the
 * other collections, the ten most recently edited articles, the
 * release-notes splash, and (admins only) the version rollout.
 */
export async function Today({ searchParams }: { searchParams: Promise<SearchParams> | SearchParams }) {
  const payload = await getPayload({ config: configPromise })
  const { user: authUser } = await payload.auth({ headers: await headers() })
  const user = authUser ? ((await payload.findByID({ collection: 'users', id: authUser.id, depth: 1 })) as User) : null

  // Anyone who has not acknowledged the running version gets the splash.
  const acknowledged = (user as (User & { latestVersion?: string | null }) | null)?.latestVersion || '0.0.0'
  const showSplash = Boolean(user) && acknowledged !== APP_VERSION
  const isAdmin = Boolean(user?.roles?.includes('admin'))
  const canCreate = Boolean(user?.roles?.some((r) => r === 'admin' || r === 'eic' || r === 'editor'))

  const { search } = await searchParams
  const query = (Array.isArray(search) ? search[0] : search)?.trim() || ''

  const [articles, rollout, others] = await Promise.all([
    payload.find({
      collection: 'articles',
      limit: 10,
      sort: '-updatedAt',
      depth: 1,
      // `title` is rich text (JSON), which Postgres can't ILIKE; the old
      // dashboard searched it and crashed on any search. plainTitle is the
      // same headline as text.
      where: query ? { plainTitle: { contains: query } } : {},
    }),
    isAdmin ? versionRollout() : Promise.resolve(null),
    query ? otherResults(query) : Promise.resolve([]),
  ])

  const firstName = user?.firstName || user?.email || 'there'
  const headshot = user?.headshot && typeof user.headshot === 'object' ? (user.headshot as Media) : null

  return (
    <div className="nr-today">
      <VersionSplash shouldShow={showSplash} version={APP_VERSION} versionName={getVersionName()} releaseNotes={getReleaseNotes()} />

      <header className="nr-today__head">
        <div>
          <h1 className="nr-today__title">Hi {firstName}</h1>
          <p className="nr-today__sub">Signed in as {roleLabel(user)}</p>
        </div>
        <div className="nr-today__actions">
          {canCreate && (
            <Link href="/newsroom/collections/articles/create" className="nr-button nr-button--primary" prefetch={false}>
              <Icon name="plus" size={14} stroke={2} /> New article
            </Link>
          )}
        </div>
      </header>

      <Suspense fallback={<div className="nr-search nr-search--loading" />}>
        <SearchField />
      </Suspense>

      <div className="nr-today__grid">
        <div className="nr-today__main">
          <div className="nr-section-head">
            <h2>{query ? `Articles matching “${query}”` : 'Recently edited'}</h2>
            <span className="nr-count">{articles.docs.length}</span>
          </div>

          {articles.docs.length > 0 ? (
            <div className="nr-table">
              <div className="nr-row nr-row--article nr-row--header" aria-hidden="true">
                <span />
                <span>Headline</span>
                <span>Section</span>
                <span className="nr-row__authors">Byline</span>
                <span className="nr-row__date">Published</span>
                <span className="nr-row__edited">Last edited</span>
              </div>
              {articles.docs.map((article) => (
                <ArticleRow key={article.id} article={article as Article} />
              ))}
            </div>
          ) : (
            <div className="nr-empty">{query ? 'No articles match. Try a different word.' : 'No articles yet. Start with “New article”.'}</div>
          )}

          {query && others.length > 0 && (
            <>
              <div className="nr-section-head nr-section-head--spaced">
                <h2>In other collections</h2>
                <span className="nr-count">{others.length}</span>
              </div>
              <div className="nr-table">
                {others.map((r, i) => (
                  <Link key={`${r.href}-${i}`} href={r.href} className="nr-row nr-row--result" prefetch={false}>
                    <span className="nr-chip">{r.collection}</span>
                    <span className="nr-row__title">{r.label}</span>
                  </Link>
                ))}
              </div>
            </>
          )}
        </div>

        <aside className="nr-today__side">
          <Link href="/newsroom/account" className="nr-card nr-profile" prefetch={false}>
            {headshot?.url ? (
              <Image src={headshot.url} alt="" width={40} height={40} className="nr-profile__photo" />
            ) : (
              <span className="nr-avatar nr-avatar--l">{firstName.charAt(0).toUpperCase()}</span>
            )}
            <span>
              <span className="nr-profile__name">{[user?.firstName, user?.lastName].filter(Boolean).join(' ') || user?.email}</span>
              <span className="nr-profile__role">{roleLabel(user)} · Edit your profile</span>
            </span>
            <Icon name="right" size={14} className="nr-profile__chevron" />
          </Link>

          {rollout && (
            <section className="nr-card">
              <header className="nr-card__head">
                <h2>Polymer version rollout</h2>
              </header>
              <div className="nr-card__body">
                <p className="nr-muted">
                  {rollout.total} unretired users across {rollout.items.length || 1} version{rollout.items.length === 1 ? '' : 's'}
                </p>
                <div className="nr-stackbar" role="img" aria-label="Users by version">
                  {rollout.items.map((item) => (
                    <span key={item.version} style={{ width: `${(item.count / Math.max(rollout.total, 1)) * 100}%`, background: item.color }} />
                  ))}
                </div>
                <ul className="nr-legend">
                  {rollout.items.map((item) => (
                    <li key={item.version}>
                      <span className="nr-legend__swatch" style={{ background: item.color }} />
                      <span className="nr-legend__label">{item.label}</span>
                      <span className="nr-legend__value">{item.count}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          )}
        </aside>
      </div>
    </div>
  )

  async function versionRollout() {
    const staff = await payload.find({
      collection: 'users',
      depth: 0,
      limit: 1000,
      pagination: false,
      where: { or: [{ retired: { equals: false } }, { retired: { exists: false } }] },
    })
    const counts = new Map<string, number>()
    for (const u of staff.docs as User[]) {
      const v = u.latestVersion?.trim() || '0.0.0'
      counts.set(v, (counts.get(v) || 0) + 1)
    }
    const items = Array.from(counts.entries())
      .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }))
      .map(([version, count], i) => ({
        version,
        // Named majors read as 1.1.0 "Indigo"; staff who never signed in since
        // version tracking began sit in the 0.0.0 bucket.
        label: getVersionName(version) ? `${version} “${getVersionName(version)}”` : version,
        count,
        color: VERSION_COLORS[i % VERSION_COLORS.length],
      }))
    return { items, total: items.reduce((sum, item) => sum + item.count, 0) }
  }

  async function otherResults(q: string) {
    const [users, media, jobTitles, layouts, opinionLayouts] = await Promise.all([
      payload.find({ collection: 'users', limit: 5, where: { or: [{ email: { contains: q } }, { firstName: { contains: q } }, { lastName: { contains: q } }] } }),
      payload.find({ collection: 'media', limit: 5, where: { or: [{ filename: { contains: q } }, { alt: { contains: q } }] } }),
      payload.find({ collection: 'job-titles', limit: 5, where: { title: { contains: q } } }),
      payload.find({ collection: 'layout', limit: 5, where: { name: { contains: q } } }),
      payload.find({ collection: 'opinion-page-layout', limit: 5, where: { or: [{ name: { contains: q } }, { editorsChoiceLabel: { contains: q } }] } }),
    ])
    return [
      ...users.docs.map((d: User) => ({ collection: 'Users', label: `${d.firstName} ${d.lastName} (${d.email})`, href: `/newsroom/collections/users/${d.id}` })),
      ...media.docs.map((d: Media) => ({ collection: 'Media', label: d.filename || d.alt || String(d.id), href: `/newsroom/collections/media/${d.id}` })),
      ...jobTitles.docs.map((d: JobTitle) => ({ collection: 'Job titles', label: d.title, href: `/newsroom/collections/job-titles/${d.id}` })),
      ...layouts.docs.map((d) => ({ collection: 'Homepage layout', label: d.name || `Layout ${d.id}`, href: `/newsroom/collections/layout/${d.id}` })),
      ...opinionLayouts.docs.map((d) => ({ collection: 'Opinion layout', label: d.name || `Opinion layout ${d.id}`, href: `/newsroom/collections/opinion-page-layout/${d.id}` })),
    ]
  }
}

const dateFmt = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'America/New_York' })
const editedFmt = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'America/New_York' })

function ArticleRow({ article }: { article: Article }) {
  const published = article._status === 'published'
  const authors = (article.authors ?? [])
    .map((a) => (typeof a === 'object' && a ? [(a as User).firstName, (a as User).lastName].filter(Boolean).join(' ') : null))
    .filter(Boolean)
    .join(', ')
  return (
    <Link href={`/newsroom/collections/articles/${article.id}`} className="nr-row nr-row--article" prefetch={false}>
      <StatusIcon published={published} />
      <span className="nr-row__title">{article.plainTitle || 'Untitled'}</span>
      <span className="nr-row__section">
        <span className={`nr-dot nr-dot--${article.section ?? 'none'}`} />
        {sectionName(article.section)}
      </span>
      <span className="nr-row__muted nr-row__authors">{authors || 'No byline'}</span>
      <span className="nr-row__muted nr-row__date">{article.publishedDate ? dateFmt.format(new Date(article.publishedDate)) : 'Not published'}</span>
      <span className="nr-row__muted nr-row__edited">{editedFmt.format(new Date(article.updatedAt))}</span>
    </Link>
  )
}

export default Today
