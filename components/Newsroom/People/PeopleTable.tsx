'use client'

import Image from 'next/image'
import Link from 'next/link'
import React, { useMemo, useState } from 'react'
import type { Person } from '@/lib/peopleRoster'
import { Icon } from '../Icon'
import { NEWSROOM } from '../routes'

type Tab = 'staff' | 'retired'
type RoleFilter = 'all' | 'masthead' | 'editors' | 'writers'
type SortKey = 'role' | 'name' | 'stories' | 'lastStory' | 'photos' | 'lastEdit'

const ROLE_FILTERS: { key: RoleFilter; label: string }[] = [
  { key: 'all', label: 'Everyone' },
  { key: 'masthead', label: 'Admin & EIC' },
  { key: 'editors', label: 'Section editors' },
  { key: 'writers', label: 'Writers' },
]

/** Sorts that read best biggest or newest first. */
const DESC_FIRST: SortKey[] = ['stories', 'lastStory', 'photos', 'lastEdit']

type Props = {
  people: Person[]
  meId: number
  /** Where "Add person" goes; null when the viewer can't create users. */
  newUrl: string | null
}

export function PeopleTable({ people, meId, newUrl }: Props) {
  const [tab, setTab] = useState<Tab>('staff')
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all')
  const [incompleteOnly, setIncompleteOnly] = useState(false)
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<{ key: SortKey; desc: boolean }>({ key: 'role', desc: false })
  const [copied, setCopied] = useState<number | null>(null)

  const staff = useMemo(() => people.filter((p) => !p.retired), [people])
  const retired = useMemo(() => people.filter((p) => p.retired), [people])
  const inTab = tab === 'staff' ? staff : retired
  const incompleteCount = staff.filter((p) => p.gaps.length > 0).length

  const rows = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean)
    const list = inTab.filter((p) => {
      if (!matchesRole(p, roleFilter)) return false
      if (tab === 'staff' && incompleteOnly && p.gaps.length === 0) return false
      if (words.length === 0) return true
      const hay = `${p.name} ${p.email} ${p.role} ${p.titles.join(' ')}`.toLowerCase()
      return words.every((w) => hay.includes(w))
    })
    return list.sort((a, b) => compare(a, b, sort.key) * (sort.desc ? -1 : 1) || byName(a, b))
  }, [inTab, roleFilter, incompleteOnly, query, sort, tab])

  function sortBy(key: SortKey) {
    setSort((s) => (s.key === key ? { key, desc: !s.desc } : { key, desc: DESC_FIRST.includes(key) }))
  }

  async function copyEmails() {
    const emails = rows.map((p) => p.email)
    try {
      await navigator.clipboard.writeText(emails.join(', '))
      setCopied(emails.length)
      window.setTimeout(() => setCopied(null), 2000)
    } catch {
      setCopied(-1)
      window.setTimeout(() => setCopied(null), 2000)
    }
  }

  const filtered = query.trim() !== '' || roleFilter !== 'all' || (tab === 'staff' && incompleteOnly)

  return (
    <>
      <header className="nr-people__head">
        <h1 className="nr-people__title">
          People <span className="nr-count">{staff.length} on staff</span>
        </h1>
        <div className="nr-people__actions">
          <label className="nr-people__search">
            <Icon name="search" size={14} />
            <input
              type="search"
              className="nr-search__input"
              placeholder="Name, email or title"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search people"
            />
          </label>
          <button type="button" className="nr-button" onClick={copyEmails} disabled={rows.length === 0} title="Copy the emails of everyone listed below">
            <Icon name="mail" size={14} />
            {copied === null ? 'Copy emails' : copied === -1 ? 'Couldn’t copy' : `Copied ${copied}`}
          </button>
          {newUrl && (
            <Link href={newUrl} className="nr-button nr-button--primary" prefetch={false}>
              <Icon name="plus" size={14} />
              Add person
            </Link>
          )}
        </div>
      </header>

      <div className="nr-people__bar">
        <div className="nr-seg" role="tablist" aria-label="Staff or retired">
          <button type="button" role="tab" aria-selected={tab === 'staff'} className="nr-seg__item" onClick={() => setTab('staff')}>
            Staff <span className="nr-count">{staff.length}</span>
          </button>
          <button type="button" role="tab" aria-selected={tab === 'retired'} className="nr-seg__item" onClick={() => setTab('retired')}>
            Retired <span className="nr-count">{retired.length}</span>
          </button>
        </div>
        <div className="nr-seg" role="group" aria-label="Role">
          {ROLE_FILTERS.map((f) => (
            <button key={f.key} type="button" aria-pressed={roleFilter === f.key} className="nr-seg__item" onClick={() => setRoleFilter(f.key)}>
              {f.label}
            </button>
          ))}
        </div>
        {tab === 'staff' && incompleteCount > 0 && (
          <button
            type="button"
            aria-pressed={incompleteOnly}
            className="nr-seg__item nr-seg__item--alone"
            onClick={() => setIncompleteOnly((v) => !v)}
            title="Staff whose public profile is missing a photo, title, one-liner, major or bio"
          >
            Incomplete profiles <span className="nr-count">{incompleteCount}</span>
          </button>
        )}
      </div>

      {rows.length === 0 ? (
        <p className="nr-empty">
          {query.trim() ? `No one matches “${query.trim()}”.` : tab === 'retired' && !filtered ? 'No one is marked retired.' : 'No one matches these filters.'}
        </p>
      ) : (
        <div className="nr-table nr-people__table" role="table" aria-label={tab === 'staff' ? 'Staff' : 'Retired staff'}>
          <div className="nr-row nr-row--header nr-row--person" role="row">
            <span aria-hidden="true" />
            <SortHead label="Name" k="name" sort={sort} onSort={sortBy} />
            <SortHead label="Role" k="role" sort={sort} onSort={sortBy} />
            <span role="columnheader" className="nr-people__col-titles">
              Title
            </span>
            <span role="columnheader" className="nr-people__col-gaps">
              {tab === 'staff' ? 'Profile' : ''}
            </span>
            <SortHead label="Stories" k="stories" sort={sort} onSort={sortBy} align="right" className="nr-people__col-stories" />
            <SortHead label="Last story" k="lastStory" sort={sort} onSort={sortBy} align="right" className="nr-people__col-laststory" />
            <SortHead label="Photos" k="photos" sort={sort} onSort={sortBy} align="right" className="nr-people__col-photos" />
            <SortHead label="Last edit" k="lastEdit" sort={sort} onSort={sortBy} align="right" className="nr-people__col-edit" />
          </div>
          {rows.map((p) => (
            <PersonRow key={p.id} person={p} isMe={p.id === meId} />
          ))}
        </div>
      )}
      {rows.length > 0 && filtered && (
        <p className="nr-people__foot">
          Showing {rows.length} of {inTab.length}
        </p>
      )}
    </>
  )
}

function PersonRow({ person: p, isMe }: { person: Person; isMe: boolean }) {
  return (
    <Link href={`${NEWSROOM}/collections/users/${p.id}`} className="nr-row nr-row--person" role="row" prefetch={false}>
      <span className="nr-people__face" aria-hidden="true">
        {p.headshot ? <Image src={p.headshot} alt="" width={28} height={28} sizes="28px" className="nr-people__photo" /> : <span className="nr-avatar">{p.initials}</span>}
      </span>
      <span className="nr-people__name" role="cell">
        <span className="nr-people__fullname">{p.name}</span>
        {isMe && <span className="nr-chip">You</span>}
        {p.lockedUntilText && (
          <span className="nr-chip nr-chip--alert" title="Too many failed sign-ins">
            Locked until {p.lockedUntilText}
          </span>
        )}
        <span className="nr-people__email">{p.email}</span>
      </span>
      <span className="nr-row__section" role="cell">
        {p.section && p.roles.includes('editor') && <span className={`nr-dot nr-dot--${p.section}`} aria-hidden="true" />}
        {p.role}
      </span>
      <span className="nr-row__muted nr-people__col-titles" role="cell" title={p.titles.join(', ')}>
        {p.titles.join(', ') || <span className="nr-people__none">—</span>}
      </span>
      <span className="nr-people__col-gaps" role="cell">
        {p.retired ? null : p.gaps.length === 0 ? (
          <span className="nr-people__complete" title="Photo, title, one-liner, major and bio are all filled in">
            <Icon name="check" size={13} stroke={2} />
            Complete
          </span>
        ) : (
          <span className="nr-people__gaps" title={`Missing: ${p.gaps.join(', ')}`}>
            {p.gaps.length === 5 ? 'Empty' : `No ${p.gaps.join(', ').toLowerCase()}`}
          </span>
        )}
      </span>
      <span className="nr-people__num nr-people__col-stories" role="cell">
        {p.stories > 0 ? p.stories : <span className="nr-people__none">—</span>}
      </span>
      <span className="nr-people__num nr-people__when nr-people__col-laststory" role="cell">
        {p.lastStoryText || <span className="nr-people__none">—</span>}
      </span>
      <span className="nr-people__num nr-people__col-photos" role="cell">
        {p.photos > 0 ? p.photos : <span className="nr-people__none">—</span>}
      </span>
      <span className="nr-people__num nr-people__col-edit" role="cell">
        {p.lastEditText || <span className="nr-people__none">—</span>}
      </span>
    </Link>
  )
}

function SortHead({
  label,
  k,
  sort,
  onSort,
  align,
  className,
}: {
  label: string
  k: SortKey
  sort: { key: SortKey; desc: boolean }
  onSort: (k: SortKey) => void
  align?: 'right'
  className?: string
}) {
  const active = sort.key === k
  return (
    <span role="columnheader" aria-sort={active ? (sort.desc ? 'descending' : 'ascending') : 'none'} className={className}>
      <button type="button" className={`nr-people__sort${align === 'right' ? ' nr-people__sort--right' : ''}${active ? ' is-active' : ''}`} onClick={() => onSort(k)}>
        {label}
        {active && <span aria-hidden="true">{sort.desc ? '↓' : '↑'}</span>}
      </button>
    </span>
  )
}

function matchesRole(p: Person, f: RoleFilter): boolean {
  if (f === 'all') return true
  const masthead = p.roles.includes('admin') || p.roles.includes('eic')
  if (f === 'masthead') return masthead
  if (f === 'editors') return !masthead && p.roles.includes('editor')
  return !masthead && !p.roles.includes('editor')
}

function lastName(p: Person): string {
  const parts = p.name.split(/\s+/)
  return (parts.length > 1 ? parts.slice(1).join(' ') : parts[0]).toLowerCase()
}

function byName(a: Person, b: Person): number {
  return lastName(a).localeCompare(lastName(b)) || a.name.localeCompare(b.name)
}

function compare(a: Person, b: Person, key: SortKey): number {
  switch (key) {
    case 'role':
      return a.rank - b.rank
    case 'name':
      return byName(a, b)
    case 'stories':
      return a.stories - b.stories
    case 'lastStory':
      return (a.lastStory ?? '').localeCompare(b.lastStory ?? '')
    case 'photos':
      return a.photos - b.photos
    case 'lastEdit':
      return (a.lastEdit ?? '').localeCompare(b.lastEdit ?? '')
  }
}
