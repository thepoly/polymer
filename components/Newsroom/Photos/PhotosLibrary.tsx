'use client'

import { useBulkUpload, useModal } from '@payloadcms/ui'
import Image from 'next/image'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import React, { useEffect, useMemo, useState, useTransition } from 'react'
import type { PhotoItem, PhotoLibrary, PhotoUse } from '@/lib/photoLibrary'
import { groupByShoot, PHOTO_VIEW_COOKIE, photoQueryString, PHOTOS_PER_PAGE, type PhotoNeed, type PhotoQuery, type PhotoView } from '@/lib/photos'
import { Icon } from '../Icon'
import { NEWSROOM } from '../routes'

type Props = {
  library: PhotoLibrary
  query: PhotoQuery
  initialView: PhotoView
  meId: number
}

const NEEDS: { key: PhotoNeed; label: string; count: (c: PhotoLibrary['counts']) => number | null; title: string }[] = [
  { key: 'all', label: 'All', count: () => null, title: 'Every photo' },
  { key: 'credit', label: 'No credit', count: (c) => c.noCredit, title: 'No photographer and no write-in credit' },
  { key: 'caption', label: 'No caption', count: (c) => c.noCaption, title: 'The caption is also the alt text blind readers hear' },
  { key: 'unused', label: 'Not used', count: (c) => c.unused, title: 'Not in any story, live blog, headshot or page' },
]

export function PhotosLibrary({ library, query, initialView, meId }: Props) {
  const router = useRouter()
  const pathname = usePathname()
  const [pending, startTransition] = useTransition()
  const [view, setView] = useState<PhotoView>(initialView)
  const [text, setText] = useState(query.q)
  const [selected, setSelected] = useState<Set<number>>(() => new Set())
  const { openModal } = useModal()
  const { drawerSlug, setCollectionSlug, setOnSuccess } = useBulkUpload()

  const isArchive = query.tab === 'archive'
  const { photos, counts, total, pages, staff } = library

  function go(change: Partial<PhotoQuery>) {
    setSelected(new Set())
    startTransition(() => router.push(`${pathname}${photoQueryString(query, change)}`, { scroll: false }))
  }

  // Search as you type, once typing pauses
  useEffect(() => {
    const q = text.trim()
    if (q === query.q) return
    const t = window.setTimeout(() => {
      startTransition(() => router.replace(`${pathname}${photoQueryString(query, { q })}`, { scroll: false }))
    }, 300)
    return () => window.clearTimeout(t)
  }, [text, query, pathname, router])

  function chooseView(v: PhotoView) {
    setView(v)
    document.cookie = `${PHOTO_VIEW_COOKIE}=${v}; path=/; max-age=31536000; samesite=lax`
  }

  function openUpload() {
    setCollectionSlug('media')
    openModal(drawerSlug)
    setOnSuccess(() => router.refresh())
  }

  function toggle(id: number) {
    setSelected((s) => {
      const next = new Set(s)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const allOnPageSelected = photos.length > 0 && photos.every((p) => selected.has(p.id))
  function toggleAll() {
    setSelected(allOnPageSelected ? new Set() : new Set(photos.map((p) => p.id)))
  }

  const otherPhotographer = typeof query.who === 'number' ? query.who : ''
  const filtered = query.q !== '' || query.who !== 'all' || query.need !== 'all'
  const groups = useMemo(() => groupByShoot(photos), [photos])
  const first = (query.page - 1) * PHOTOS_PER_PAGE + 1

  return (
    <>
      <header className="nr-photos__head">
        <h1 className="nr-photos__title">
          Photos <span className="nr-count">{counts.uploads.toLocaleString()} uploaded</span>
        </h1>
        <div className="nr-photos__actions">
          <label className="nr-photos__search">
            <Icon name="search" size={14} />
            <input
              type="search"
              className="nr-search__input"
              placeholder="Caption, shoot, photographer or file"
              value={text}
              onChange={(e) => setText(e.target.value)}
              aria-label="Search photos"
            />
          </label>
          <button type="button" className="nr-button nr-button--primary" onClick={openUpload}>
            <Icon name="upload" size={14} />
            Upload
          </button>
        </div>
      </header>

      <div className="nr-photos__bar">
        <div className="nr-seg" role="tablist" aria-label="Library">
          <button type="button" role="tab" aria-selected={!isArchive} className="nr-seg__item" onClick={() => go({ tab: 'uploads', need: 'all' })}>
            Uploads <span className="nr-count">{counts.uploads.toLocaleString()}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={isArchive}
            className="nr-seg__item"
            onClick={() => go({ tab: 'archive', need: 'all', who: 'all' })}
            title="Photos from the old site's archive"
          >
            Old site <span className="nr-count">{counts.archive.toLocaleString()}</span>
          </button>
        </div>
        {!isArchive && (
          <>
            <div className="nr-seg" role="group" aria-label="Photographer">
              <button type="button" aria-pressed={query.who === 'all'} className="nr-seg__item" onClick={() => go({ who: 'all' })}>
                Everyone
              </button>
              <button type="button" aria-pressed={query.who === 'me'} className="nr-seg__item" onClick={() => go({ who: 'me' })}>
                Mine <span className="nr-count">{counts.mine}</span>
              </button>
              <select
                className={`nr-seg__item nr-photos__who${otherPhotographer ? ' is-set' : ''}`}
                value={otherPhotographer}
                onChange={(e) => go({ who: e.target.value ? Number(e.target.value) : 'all' })}
                aria-label="Photos by"
              >
                <option value="">By photographer…</option>
                {staff
                  .filter((s) => s.id !== meId)
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                      {s.retired ? ' (alum)' : ''}
                    </option>
                  ))}
              </select>
            </div>
            <div className="nr-seg" role="group" aria-label="Needs">
              {NEEDS.map((n) => {
                const count = n.count(counts)
                return (
                  <button key={n.key} type="button" aria-pressed={query.need === n.key} className="nr-seg__item" onClick={() => go({ need: n.key })} title={n.title}>
                    {n.label}
                    {count !== null && <span className="nr-count">{count}</span>}
                  </button>
                )
              })}
            </div>
          </>
        )}
        <div className="nr-seg nr-photos__view" role="group" aria-label="View">
          <button type="button" aria-pressed={view === 'grid'} className="nr-seg__item" onClick={() => chooseView('grid')} title="Contact sheet">
            <Icon name="grid" size={14} />
            <span className="nr-photos__view-label">Grid</span>
          </button>
          <button type="button" aria-pressed={view === 'table'} className="nr-seg__item" onClick={() => chooseView('table')} title="Table">
            <Icon name="list" size={14} />
            <span className="nr-photos__view-label">Table</span>
          </button>
        </div>
      </div>

      {selected.size > 0 && !isArchive && <SelectionBar ids={[...selected]} staff={staff} onDone={() => { setSelected(new Set()); router.refresh() }} onClear={() => setSelected(new Set())} />}

      <div className={`nr-photos__body${pending ? ' is-pending' : ''}`}>
        {photos.length === 0 ? (
          <p className="nr-empty">{query.q ? `No photos match “${query.q}”.` : filtered ? 'No photos match these filters.' : 'No photos yet.'}</p>
        ) : view === 'grid' ? (
          <div className="nr-photos__sheet">
            {groups.map((g) => (
              <section key={g.key} className="nr-photos__group" aria-label={g.shoot ?? undefined}>
                {!isArchive && (g.shoot || groups.some((x) => x.shoot)) && (
                  <h2 className="nr-photos__group-head">
                    <span className="nr-photos__group-shoot">{g.shoot ?? 'No shoot'}</span>
                    {g.creditName && <span className="nr-photos__group-credit">{g.creditName}</span>}
                    <span className="nr-count">{g.photos.length}</span>
                  </h2>
                )}
                <div className="nr-photos__grid">
                  {g.photos.map((p) => (
                    <Tile key={p.id} photo={p} selected={selected.has(p.id)} onToggle={isArchive ? null : () => toggle(p.id)} />
                  ))}
                </div>
              </section>
            ))}
          </div>
        ) : (
          <PhotoTable photos={photos} isArchive={isArchive} selected={selected} onToggle={toggle} allSelected={allOnPageSelected} onToggleAll={toggleAll} />
        )}
      </div>

      {total > 0 && (
        <nav className="nr-photos__foot" aria-label="Pages">
          <span>
            {first.toLocaleString()}–{(first + photos.length - 1).toLocaleString()} of {total.toLocaleString()}
          </span>
          {view === 'grid' && !isArchive && (
            <button type="button" className="nr-photos__link" onClick={toggleAll}>
              {allOnPageSelected ? 'Clear selection' : 'Select this page'}
            </button>
          )}
          {pages > 1 && (
            <span className="nr-photos__pager">
              <button type="button" className="nr-button" disabled={query.page <= 1} onClick={() => go({ page: query.page - 1 })}>
                Newer
              </button>
              <span className="nr-count">
                Page {query.page} of {pages}
              </span>
              <button type="button" className="nr-button" disabled={query.page >= pages} onClick={() => go({ page: query.page + 1 })}>
                Older
              </button>
            </span>
          )}
        </nav>
      )}
    </>
  )
}

function editHref(p: PhotoItem) {
  return `${NEWSROOM}/collections/media/${p.id}`
}

function Thumb({ photo, sizes }: { photo: PhotoItem; sizes: string }) {
  if (!photo.thumb) return <span className="nr-photos__nothumb">No file</span>
  return (
    <Image
      src={photo.thumb}
      alt=""
      fill
      sizes={sizes}
      className="nr-photos__img"
      // The old site's files are served by its archive, which the optimizer can't reach
      unoptimized={photo.thumb.startsWith('/archive/') || /^https?:/.test(photo.thumb)}
    />
  )
}

function Tile({ photo: p, selected, onToggle }: { photo: PhotoItem; selected: boolean; onToggle: (() => void) | null }) {
  return (
    <figure className={`nr-photos__tile${selected ? ' is-selected' : ''}`}>
      <Link href={editHref(p)} className="nr-photos__frame" prefetch={false} title={p.label}>
        <Thumb photo={p} sizes="(max-width: 760px) 50vw, 220px" />
      </Link>
      {onToggle && (
        <label className="nr-photos__check" title={selected ? 'Deselect' : 'Select'}>
          <input type="checkbox" checked={selected} onChange={onToggle} aria-label={`Select ${p.label}`} />
        </label>
      )}
      <figcaption className="nr-photos__meta">
        <Link href={editHref(p)} className={`nr-photos__caption${p.caption ? '' : ' is-missing'}`} prefetch={false}>
          {p.caption || (p.isArchive ? p.label : 'No caption')}
        </Link>
        {!p.isArchive && (
          <span className="nr-photos__line">
            {p.creditName ? <span className="nr-photos__credit">{p.creditName}</span> : <span className="nr-photos__flag">No credit</span>}
            <Uses uses={p.uses} />
          </span>
        )}
      </figcaption>
    </figure>
  )
}

function Uses({ uses, full }: { uses: PhotoUse[] | null; full?: boolean }) {
  if (!uses) return null
  if (uses.length === 0) return <span className="nr-photos__unused">Not used</span>
  const [firstUse, ...rest] = uses
  const all = uses.map((u) => `${u.label}${u.draft ? ' (draft)' : ''}`).join('\n')
  if (full) {
    return (
      <span className="nr-photos__uses" title={all}>
        <UseLink use={firstUse} />
        {rest.length > 0 && <span className="nr-count"> +{rest.length}</span>}
      </span>
    )
  }
  return (
    <span className="nr-photos__used" title={`Used in:\n${all}`}>
      {uses.length === 1 ? <UseLink use={firstUse} short /> : `Used in ${uses.length}`}
    </span>
  )
}

function UseLink({ use, short }: { use: PhotoUse; short?: boolean }) {
  const text = short ? `In ${use.kind === 'headshot' ? 'a headshot' : use.kind === 'live' ? 'a live blog' : use.kind === 'story' || use.kind === 'author' ? 'a story' : use.label}` : use.label
  const body = (
    <>
      {text}
      {use.draft && <span className="nr-photos__draft"> draft</span>}
    </>
  )
  return use.href ? (
    <Link href={use.href} className="nr-photos__uselink" prefetch={false}>
      {body}
    </Link>
  ) : (
    <span>{body}</span>
  )
}

function PhotoTable({
  photos,
  isArchive,
  selected,
  onToggle,
  allSelected,
  onToggleAll,
}: {
  photos: PhotoItem[]
  isArchive: boolean
  selected: Set<number>
  onToggle: (id: number) => void
  allSelected: boolean
  onToggleAll: () => void
}) {
  return (
    <div className={`nr-table nr-photos__table${isArchive ? ' is-archive' : ''}`} role="table" aria-label="Photos">
      <div className="nr-row nr-row--header nr-row--photo" role="row">
        <span role="columnheader">{!isArchive && <input type="checkbox" checked={allSelected} onChange={onToggleAll} aria-label="Select this page" />}</span>
        <span aria-hidden="true" />
        <span role="columnheader">Caption</span>
        <span role="columnheader" className="nr-photos__col-credit">
          {isArchive ? '' : 'Credit'}
        </span>
        <span role="columnheader" className="nr-photos__col-shoot">
          {isArchive ? '' : 'Shoot'}
        </span>
        <span role="columnheader" className="nr-photos__col-uses">
          {isArchive ? '' : 'Used in'}
        </span>
        <span role="columnheader" className="nr-photos__col-size">
          Size
        </span>
        <span role="columnheader" className="nr-photos__col-date">
          Uploaded
        </span>
      </div>
      {photos.map((p) => (
        <div key={p.id} className={`nr-row nr-row--photo${selected.has(p.id) ? ' is-selected' : ''}`} role="row">
          <span role="cell">{!isArchive && <input type="checkbox" checked={selected.has(p.id)} onChange={() => onToggle(p.id)} aria-label={`Select ${p.label}`} />}</span>
          <Link href={editHref(p)} className="nr-photos__rowthumb" prefetch={false} aria-hidden="true" tabIndex={-1}>
            <Thumb photo={p} sizes="56px" />
          </Link>
          <Link href={editHref(p)} className="nr-photos__rowcaption" role="cell" prefetch={false}>
            <span className={p.caption ? '' : 'nr-photos__missing'}>{p.caption || (p.isArchive ? p.label : 'No caption')}</span>
            <span className="nr-photos__file">{p.filename}</span>
          </Link>
          <span role="cell" className="nr-photos__col-credit">
            {isArchive ? null : p.creditName ? <span className="nr-photos__credit">{p.creditName}</span> : <span className="nr-photos__flag">No credit</span>}
          </span>
          <span role="cell" className="nr-row__muted nr-photos__col-shoot">
            {p.shoot ?? ''}
            {p.takenOnText && <span className="nr-photos__taken"> · {p.takenOnText}</span>}
          </span>
          <span role="cell" className="nr-photos__col-uses">
            <Uses uses={p.uses} full />
          </span>
          <span role="cell" className="nr-photos__num nr-photos__col-size" title={p.width && p.height ? `${p.width} × ${p.height}` : undefined}>
            {p.sizeText}
          </span>
          <span role="cell" className="nr-photos__num nr-photos__col-date">
            {p.uploadedText}
          </span>
        </div>
      ))}
    </div>
  )
}

function SelectionBar({ ids, staff, onDone, onClear }: { ids: number[]; staff: PhotoLibrary['staff']; onDone: () => void; onClear: () => void }) {
  const [credit, setCredit] = useState('')
  const [shoot, setShoot] = useState('')
  const [state, setState] = useState<'idle' | 'saving' | 'error'>('idle')

  async function apply() {
    const data: Record<string, unknown> = {}
    if (credit) {
      data.photographer = Number(credit)
      data.writeInPhotographer = null
    }
    if (shoot.trim()) data.shoot = shoot.trim()
    if (Object.keys(data).length === 0) return
    setState('saving')
    const sp = new URLSearchParams()
    ids.forEach((id, i) => sp.set(`where[id][in][${i}]`, String(id)))
    try {
      const res = await fetch(`/api/media?${sp.toString()}`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      if (!res.ok) throw new Error(String(res.status))
      setState('idle')
      onDone()
    } catch {
      setState('error')
    }
  }

  const ready = Boolean(credit || shoot.trim())
  return (
    <div className="nr-photos__selection" role="region" aria-label="Selected photos">
      <strong>{ids.length} selected</strong>
      <label className="nr-photos__field">
        Credit to
        <select value={credit} onChange={(e) => setCredit(e.target.value)}>
          <option value="">Keep as is</option>
          {staff
            .filter((s) => !s.retired)
            .map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          {staff.some((s) => s.retired) && (
            <optgroup label="Alumni">
              {staff
                .filter((s) => s.retired)
                .map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
            </optgroup>
          )}
        </select>
      </label>
      <label className="nr-photos__field">
        Shoot
        <input type="text" value={shoot} onChange={(e) => setShoot(e.target.value)} placeholder="Keep as is" />
      </label>
      <button type="button" className="nr-button nr-button--primary" disabled={!ready || state === 'saving'} onClick={apply}>
        {state === 'saving' ? 'Saving…' : 'Apply'}
      </button>
      <button type="button" className="nr-button" onClick={onClear}>
        Clear
      </button>
      {state === 'error' && <span className="nr-photos__flag">Couldn’t save. Try again.</span>}
    </div>
  )
}
