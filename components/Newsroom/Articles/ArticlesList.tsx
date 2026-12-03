'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import React, { useEffect, useState, useTransition } from 'react'
import { ARTICLE_SECTIONS, articleQueryString, ARTICLES_PER_PAGE, type ArticleQuery, type ArticleSort, type ArticleStatusFilter } from '@/lib/articleDesk'
import type { ArticleDesk, ArticleItem } from '@/lib/articleDeskData'
import { Icon } from '../Icon'
import { NEWSROOM } from '../routes'
import { StatusIcon } from '../StatusIcon'

type Props = {
  desk: ArticleDesk
  query: ArticleQuery
  /** Where "New article" goes; null when the viewer can't create articles. */
  newUrl: string | null
}

const STATUSES: { key: ArticleStatusFilter; label: string; title?: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'draft', label: 'Drafts', title: 'Never published' },
  { key: 'changed', label: 'Unpublished changes', title: 'Published, with a newer draft saved' },
  { key: 'published', label: 'Published' },
]

const SECTION_NAME: Record<string, string> = { news: 'News', features: 'Features', opinion: 'Opinion', sports: 'Sports' }

export function ArticlesList({ desk, query, newUrl }: Props) {
  const router = useRouter()
  const pathname = usePathname()
  const [pending, startTransition] = useTransition()
  const [text, setText] = useState(query.q)
  const { articles, total, pages, stats } = desk

  function go(change: Partial<ArticleQuery>) {
    startTransition(() => router.push(`${pathname}${articleQueryString(query, change)}`, { scroll: false }))
  }

  // Search as you type, once typing pauses
  useEffect(() => {
    const q = text.trim()
    if (q === query.q) return
    const t = window.setTimeout(() => {
      startTransition(() => router.replace(`${pathname}${articleQueryString(query, { q })}`, { scroll: false }))
    }, 300)
    return () => window.clearTimeout(t)
  }, [text, query, pathname, router])

  const filtered = query.q !== '' || query.status !== 'all' || query.section !== 'all' || query.mine
  const first = (query.page - 1) * ARTICLES_PER_PAGE + 1
  const sem = stats.semesterBySection

  return (
    <>
      <header className="nr-articles__head">
        <h1 className="nr-articles__title">
          Articles <span className="nr-count">{stats.published.toLocaleString()} published</span>
        </h1>
        <div className="nr-articles__actions">
          <label className="nr-articles__search">
            <Icon name="search" size={14} />
            <input
              type="search"
              className="nr-search__input"
              placeholder="Headline, kicker, byline or link"
              value={text}
              onChange={(e) => setText(e.target.value)}
              aria-label="Search articles"
            />
          </label>
          {newUrl && (
            <Link href={newUrl} className="nr-button nr-button--primary" prefetch={false}>
              <Icon name="plus" size={14} />
              New article
            </Link>
          )}
        </div>
      </header>

      <div className="nr-stats__tiles nr-articles__tiles">
        <div className="nr-stats__tile">
          <span className="nr-stats__label">Published</span>
          <span className="nr-stats__value">{stats.published.toLocaleString()}</span>
          <span className="nr-stats__sub">{stats.publishedWeek > 0 ? `${stats.publishedWeek} in the last 7 days` : 'None in the last 7 days'}</span>
        </div>
        <div className="nr-stats__tile">
          <span className="nr-stats__label">Drafts</span>
          <span className="nr-stats__value">{stats.drafts.toLocaleString()}</span>
          <span className="nr-stats__sub">{stats.drafts > 0 ? `Oldest last saved ${stats.oldestDraftText}` : 'Never published'}</span>
        </div>
        <div className="nr-stats__tile">
          <span className="nr-stats__label">Unpublished changes</span>
          <span className="nr-stats__value">{stats.changed.toLocaleString()}</span>
          <span className="nr-stats__sub">Live, newer draft saved</span>
        </div>
        <div className="nr-stats__tile">
          <span className="nr-stats__label">Published since {stats.semesterSince}</span>
          <span className="nr-stats__value">{stats.semester.toLocaleString()}</span>
          <span className="nr-stats__sub nr-articles__split" aria-label={ARTICLE_SECTIONS.map((s) => `${SECTION_NAME[s]} ${sem[s]}`).join(', ')}>
            {ARTICLE_SECTIONS.map((s) => (
              <span key={s} title={SECTION_NAME[s]}>
                <span className={`nr-dot nr-dot--${s}`} aria-hidden="true" />
                {sem[s]}
              </span>
            ))}
          </span>
        </div>
      </div>

      <div className="nr-articles__bar">
        <div className="nr-seg" role="group" aria-label="Status">
          {STATUSES.map((s) => (
            <button key={s.key} type="button" aria-pressed={query.status === s.key} className="nr-seg__item" onClick={() => go({ status: s.key })} title={s.title}>
              {s.label}
            </button>
          ))}
        </div>
        <div className="nr-seg" role="group" aria-label="Section">
          <button type="button" aria-pressed={query.section === 'all'} className="nr-seg__item" onClick={() => go({ section: 'all' })}>
            Every section
          </button>
          {ARTICLE_SECTIONS.map((s) => (
            <button key={s} type="button" aria-pressed={query.section === s} className="nr-seg__item" onClick={() => go({ section: s })} aria-label={SECTION_NAME[s]} title={SECTION_NAME[s]}>
              <span className={`nr-dot nr-dot--${s}`} aria-hidden="true" />
              <span className="nr-articles__seclabel">{SECTION_NAME[s]}</span>
            </button>
          ))}
        </div>
        <button
          type="button"
          aria-pressed={query.mine}
          className="nr-seg__item nr-seg__item--alone"
          onClick={() => go({ mine: !query.mine })}
          title="Stories with you in the byline, or that you saved last"
        >
          Mine <span className="nr-count">{stats.mine}</span>
        </button>
      </div>

      <div className={`nr-articles__body${pending ? ' is-pending' : ''}`}>
        {articles.length === 0 ? (
          <p className="nr-empty">{query.q ? `No articles match “${query.q}”.` : filtered ? 'No articles match these filters.' : 'No articles yet.'}</p>
        ) : (
          <div className="nr-table" role="table" aria-label="Articles">
            <div className="nr-row nr-row--header nr-row--story" role="row">
              <span aria-hidden="true" />
              <span role="columnheader">Headline</span>
              <span role="columnheader" className="nr-articles__col-section">
                Section
              </span>
              <span role="columnheader" className="nr-articles__col-byline">
                Byline
              </span>
              <SortHead label="Published" k="published" sort={query.sort} onSort={(sort) => go({ sort })} className="nr-articles__col-published" />
              <SortHead label="Last saved" k="edited" sort={query.sort} onSort={(sort) => go({ sort })} />
            </div>
            {articles.map((a) => (
              <ArticleRow key={a.id} article={a} />
            ))}
          </div>
        )}
      </div>

      {total > 0 && (
        <nav className="nr-articles__foot" aria-label="Pages">
          <span>
            {first.toLocaleString()}–{(first + articles.length - 1).toLocaleString()} of {total.toLocaleString()}
          </span>
          {pages > 1 && (
            <span className="nr-articles__pager">
              <button type="button" className="nr-button" disabled={query.page <= 1} onClick={() => go({ page: query.page - 1 })}>
                Previous
              </button>
              <span className="nr-count">
                Page {query.page} of {pages}
              </span>
              <button type="button" className="nr-button" disabled={query.page >= pages} onClick={() => go({ page: query.page + 1 })}>
                Next
              </button>
            </span>
          )}
        </nav>
      )}
    </>
  )
}

function ArticleRow({ article: a }: { article: ArticleItem }) {
  return (
    <Link href={`${NEWSROOM}/collections/articles/${a.id}`} className="nr-row nr-row--story" role="row" prefetch={false}>
      <span className="nr-articles__status" role="cell">
        <StatusIcon published={a.status !== 'draft'} />
      </span>
      <span className="nr-articles__headline" role="cell">
        <span className="nr-articles__name" title={a.kicker ? `${a.kicker}: ${a.title}` : a.title}>
          {a.title}
        </span>
        {a.breaking && <span className="nr-chip nr-chip--alert">Breaking</span>}
        {a.status === 'changed' && (
          <span className="nr-chip nr-chip--changed" title="A newer draft is saved and not yet published">
            Unpublished changes
          </span>
        )}
      </span>
      <span className="nr-row__section nr-articles__col-section" role="cell">
        {a.section ? (
          <>
            <span className={`nr-dot nr-dot--${a.section}`} aria-hidden="true" />
            {SECTION_NAME[a.section]}
          </>
        ) : (
          <span className="nr-articles__none">—</span>
        )}
      </span>
      <span className="nr-row__muted nr-articles__col-byline" role="cell" title={a.byline || undefined}>
        {a.byline || <span className="nr-articles__none">—</span>}
      </span>
      <span className="nr-articles__when nr-articles__col-published" role="cell">
        {a.publishedText || <span className="nr-articles__none">—</span>}
      </span>
      <span className="nr-articles__when" role="cell" title={a.editedBy ? `Saved by ${a.editedBy}` : undefined}>
        {a.editedText}
        {a.editedBy && <span className="nr-articles__by"> · {a.editedBy}</span>}
      </span>
    </Link>
  )
}

function SortHead({ label, k, sort, onSort, className }: { label: string; k: ArticleSort; sort: ArticleSort; onSort: (k: ArticleSort) => void; className?: string }) {
  const active = sort === k
  return (
    <span role="columnheader" aria-sort={active ? 'descending' : 'none'} className={className}>
      <button type="button" className={`nr-articles__sort${active ? ' is-active' : ''}`} onClick={() => onSort(k)} title={`Newest ${label.toLowerCase()} first`}>
        {label}
        {active && <span aria-hidden="true">↓</span>}
      </button>
    </span>
  )
}
