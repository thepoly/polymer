import React from 'react'
import { Photo } from '../Chrome'
import { Icon } from '../Icon'
import { activity, budget, counts, homepage, inbox, me, recentPhotos, SECTIONS, STATUS_ORDER } from '../data'
import { PD_SECTION, PD_STATUS, PdLabel, PdRail, PdSectionTag, PdTopbar } from './Shell'

const PHOTO_COLOR = { none: 'var(--pd-text-3)', assigned: 'var(--pd-amber)', in: 'var(--pd-blue)', set: 'var(--pd-green)' } as const

export function DeskToday() {
  return (
    <div className="pd min-h-screen">
      <PdTopbar />
      <div className="flex">
        <PdRail active="Today" />

        <main className="min-w-0 flex-1 px-5 pt-5 pb-24">
          {/* Readout */}
          <div className="flex items-end justify-between">
            <div>
              <PdLabel>PRODUCTION NIGHT · {me.first.toUpperCase()}</PdLabel>
              <h1 className="pd-cond mt-1 text-[28px] leading-none font-semibold tracking-[0.01em]">Issue 8 board</h1>
            </div>
            <div className="flex gap-px overflow-hidden rounded-md border border-(--pd-line) bg-(--pd-line)">
              {[
                { n: counts.total, l: 'STORIES', c: 'var(--pd-text)' },
                { n: counts.inEdit, l: 'WITH EDITORS', c: 'var(--pd-amber)' },
                { n: counts.ready, l: 'READY / LIVE', c: 'var(--pd-green)' },
                { n: counts.photosMissing, l: 'NEED PHOTOS', c: 'var(--pd-red)' },
              ].map((s) => (
                <div key={s.l} className="min-w-[118px] bg-(--pd-panel) px-4 py-2">
                  <div className="pd-mono text-[24px] leading-none font-medium tabular-nums" style={{ color: s.c }}>
                    {String(s.n).padStart(2, '0')}
                  </div>
                  <PdLabel className="mt-1 block text-[9.5px]">{s.l}</PdLabel>
                </div>
              ))}
            </div>
          </div>

          {/* Filters */}
          <div className="mt-5 flex items-center gap-1.5">
            {['ALL', ...SECTIONS.map((s) => s.toUpperCase())].map((f, i) => (
              <span
                key={f}
                className={`pd-cond cursor-pointer rounded px-2.5 py-1 text-[11px] font-semibold tracking-[0.12em] ${i === 0 ? 'bg-(--pd-text) text-(--pd-bg)' : 'border border-(--pd-line) text-(--pd-text-2) hover:border-(--pd-line-2)'}`}
              >
                {f}
              </span>
            ))}
            <span className="ml-auto flex items-center gap-4 text-[11.5px] text-(--pd-text-3)">
              {(['none', 'assigned', 'in', 'set'] as const).map((p) => (
                <span key={p} className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-sm" style={{ background: PHOTO_COLOR[p] }} />
                  {p === 'none' ? 'No photo' : p === 'assigned' ? 'Photo assigned' : p === 'in' ? 'Photos in' : 'Photo set'}
                </span>
              ))}
            </span>
          </div>

          {/* Board */}
          <div className="mt-3 grid grid-cols-6 items-start gap-3">
            {STATUS_ORDER.map((status) => {
              const items = budget.filter((s) => s.status === status)
              return (
                <section key={status} className="rounded-md border border-(--pd-line) bg-(--pd-panel)">
                  <header className="flex items-center justify-between border-b border-(--pd-line) px-3 py-2" style={{ boxShadow: `inset 0 2px 0 ${PD_STATUS[status].color}` }}>
                    <span className="pd-cond text-[11.5px] font-semibold tracking-[0.14em]" style={{ color: PD_STATUS[status].color }}>
                      {PD_STATUS[status].label}
                    </span>
                    <span className="pd-mono text-[11px] text-(--pd-text-3)">{items.length}</span>
                  </header>
                  <div className="space-y-2 p-2">
                    {items.map((s) => {
                      const pct = Math.min(100, Math.round((s.words / s.target) * 100))
                      return (
                        <article key={s.id} className="cursor-pointer rounded border border-(--pd-line) bg-(--pd-panel-2) p-2.5 hover:border-(--pd-line-2)">
                          <div className="flex items-center justify-between">
                            <PdSectionTag section={s.section} />
                            <span className="h-2 w-2 rounded-sm" title={s.photo} style={{ background: PHOTO_COLOR[s.photo] }} />
                          </div>
                          <h3 className="mt-1.5 text-[13px] leading-snug font-medium">{s.title}</h3>
                          <div className="mt-2 flex items-center justify-between text-[11px] text-(--pd-text-3)">
                            <span>{s.writer}</span>
                            <span className="pd-mono">{s.updated.replace(' ago', '')}</span>
                          </div>
                          <div className="mt-1.5 flex items-center gap-2">
                            <span className="relative h-[3px] flex-1 rounded-full bg-(--pd-line)">
                              <span className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${pct}%`, background: PD_SECTION[s.section] }} />
                            </span>
                            <span className="pd-mono text-[10px] text-(--pd-text-3) tabular-nums">{s.words}w</span>
                          </div>
                        </article>
                      )
                    })}
                    <div className="flex h-8 cursor-pointer items-center justify-center rounded border border-dashed border-(--pd-line) text-(--pd-text-3) hover:text-(--pd-text-2)">
                      <Icon name="plus" size={13} />
                    </div>
                  </div>
                </section>
              )
            })}
          </div>

          {/* Lower panels */}
          <div className="mt-3 grid grid-cols-[1.3fr_1fr_1fr] gap-3">
            <section className="rounded-md border border-(--pd-line) bg-(--pd-panel)">
              <header className="flex items-center justify-between border-b border-(--pd-line) px-3 py-2">
                <PdLabel>WIRE</PdLabel>
                <span className="pd-mono flex items-center gap-1.5 text-[10.5px] text-(--pd-green)">
                  <span className="h-1.5 w-1.5 rounded-full bg-(--pd-green)" /> LIVE
                </span>
              </header>
              <ul className="pd-mono divide-y divide-(--pd-line) text-[11.5px]">
                {activity.map((a) => (
                  <li key={a.target + a.when} className="grid grid-cols-[52px_1fr] gap-2 px-3 py-2">
                    <span className="text-(--pd-text-3)">-{a.when.replace(' ', '')}</span>
                    <span className="truncate text-(--pd-text-2)">
                      <span className="text-(--pd-text)">{a.initials}</span> {a.what} <span className="text-(--pd-text)">{a.target}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="rounded-md border border-(--pd-line) bg-(--pd-panel)">
              <header className="flex items-center justify-between border-b border-(--pd-line) px-3 py-2">
                <PdLabel>HOMEPAGE · NOW</PdLabel>
                <span className="cursor-pointer text-[11.5px] text-(--pd-text-2) hover:text-(--pd-text)">Edit</span>
              </header>
              <div className="p-3">
                <div className="relative">
                  <Photo name={homepage.lead.image} className="aspect-[2/1] w-full rounded" sizes="420px" />
                  <span className="pd-cond absolute top-2 left-2 rounded-sm bg-black/70 px-1.5 py-0.5 text-[10px] font-semibold tracking-[0.14em]">LEAD</span>
                </div>
                <div className="mt-2 text-[13px] font-medium">{homepage.lead.title}</div>
                <ol className="mt-2 space-y-1">
                  {homepage.slots.map((s, i) => (
                    <li key={s.title} className="flex gap-2 text-[12px] text-(--pd-text-2)">
                      <span className="pd-mono text-(--pd-text-3)">{String(i + 2).padStart(2, '0')}</span>
                      <span className="truncate">{s.title}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </section>

            <div className="flex flex-col gap-3">
              <button className="flex items-center justify-between rounded-md border border-(--pd-red) bg-[rgba(255,59,78,0.08)] px-4 py-3 text-left">
                <span>
                  <span className="pd-cond block text-[13px] font-semibold tracking-[0.14em] text-(--pd-red)">BREAKING NEWS</span>
                  <span className="text-[11.5px] text-(--pd-text-2)">Publish and push to every phone</span>
                </span>
                <Icon name="bolt" size={20} className="text-(--pd-red)" />
              </button>
              <section className="rounded-md border border-(--pd-line) bg-(--pd-panel) px-3 py-2.5">
                <PdLabel>INBOX</PdLabel>
                <div className="mt-1.5 flex gap-5">
                  {[
                    { n: inbox.letters, l: 'letters' },
                    { n: inbox.opEds, l: 'op-ed' },
                    { n: inbox.newsletter, l: 'signups' },
                  ].map((x) => (
                    <span key={x.l}>
                      <span className="pd-mono text-[18px] tabular-nums">{x.n}</span> <span className="text-[11.5px] text-(--pd-text-3)">{x.l}</span>
                    </span>
                  ))}
                </div>
              </section>
              <section className="flex-1 rounded-md border border-(--pd-line) bg-(--pd-panel) p-2">
                <div className="mb-1.5 flex items-center justify-between px-1">
                  <PdLabel>NEW PHOTOS</PdLabel>
                  <span className="pd-mono text-[10.5px] text-(--pd-text-3)">14 · SC</span>
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {recentPhotos.map((p) => (
                    <Photo key={p} name={p} className="aspect-[3/2] rounded-sm" sizes="120px" />
                  ))}
                </div>
              </section>
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}
