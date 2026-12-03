import React from 'react'
import { Icon, PolyP } from '../Icon'
import { edition, me, type Status } from '../data'

const NAV = ['Today', 'Stories', 'Live', 'Homepage', 'News', 'Features', 'Opinion', 'Sports', 'Photos', 'Inbox', 'People', 'Settings']

export function NpMasthead({ active = 'Today', compact = false }: { active?: string; compact?: boolean }) {
  return (
    <header className="bg-(--np-paper)">
      <div className={`mx-auto flex max-w-[1440px] items-end justify-between px-10 ${compact ? 'pt-4 pb-3' : 'pt-7 pb-4'}`}>
        <div className="flex items-end gap-3">
          <span className="text-(--np-red)">
            <PolyP size={compact ? 22 : 30} />
          </span>
          <div className="leading-none">
            <div className={`np-serif font-bold tracking-[-0.01em] ${compact ? 'text-[22px]' : 'text-[30px]'}`}>The Polytechnic</div>
          </div>
          <span className="np-meta mb-[3px] text-(--np-red)">Newsroom</span>
        </div>
        <div className="flex items-center gap-5">
          <label className="flex w-[260px] items-center gap-2 border-b border-(--np-ink) pb-1 text-(--np-ink-3)">
            <Icon name="search" size={15} />
            <span className="np-serif text-[15px] italic">Search stories, people, photos</span>
            <span className="ml-auto text-[11px]">⌘K</span>
          </label>
          <button className="flex items-center gap-1.5 bg-(--np-ink) px-3.5 py-2 text-[13px] font-semibold text-(--np-paper)">
            <Icon name="plus" size={14} stroke={2} /> New story
          </button>
          <span className="np-meta flex h-9 w-9 items-center justify-center rounded-full border border-(--np-ink) text-[11px] tracking-[0.06em]">
            {me.initials}
          </span>
        </div>
      </div>
      {!compact && (
        <div className="mx-auto max-w-[1440px] px-10">
          <div className="flex items-center justify-between border-y-[3px] border-double border-(--np-ink) py-1.5">
            <span className="np-meta">{edition.date}</span>
            <span className="np-meta">
              Vol. {edition.volume} · No. {edition.issue} · Production night
            </span>
            <span className="np-meta text-(--np-red)">To press in {edition.toPress}</span>
          </div>
        </div>
      )}
      <nav className="mx-auto max-w-[1440px] px-10">
        <ul className={`flex gap-6 border-b border-(--np-ink) ${compact ? 'border-t' : ''}`}>
          {NAV.map((item) => (
            <li key={item}>
              <span
                className={`np-meta relative block cursor-pointer py-2.5 ${item === active ? 'text-(--np-ink)' : 'text-(--np-ink-3) hover:text-(--np-ink)'}`}
              >
                {item}
                {item === 'Inbox' && <sup className="ml-0.5 text-(--np-red)">4</sup>}
                {item === active && <span className="absolute inset-x-0 -bottom-px h-[3px] bg-(--np-red)" />}
              </span>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  )
}

const STATUS_STYLE: Record<Status, { mark: string; label: string; text: string }> = {
  pitched: { mark: 'border border-(--np-ink-3)', label: 'Pitched', text: 'text-(--np-ink-3)' },
  drafting: { mark: 'bg-(--np-ink-3)', label: 'Drafting', text: 'text-(--np-ink-2)' },
  editing: { mark: 'bg-(--np-amber)', label: 'In edit', text: 'text-(--np-amber)' },
  copy: { mark: 'bg-(--np-ink)', label: 'Copy desk', text: 'text-(--np-ink)' },
  ready: { mark: 'bg-(--np-green)', label: 'Ready', text: 'text-(--np-green)' },
  published: { mark: 'bg-(--np-red)', label: 'Published', text: 'text-(--np-red)' },
}

export function NpStatus({ status }: { status: Status }) {
  const s = STATUS_STYLE[status]
  return (
    <span className={`np-meta inline-flex items-center gap-1.5 text-[9.5px] whitespace-nowrap ${s.text}`}>
      <span className={`inline-block h-[7px] w-[7px] ${s.mark}`} />
      {s.label}
    </span>
  )
}

export function NpRuleHead({ children, aside }: { children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <div className="mb-4 flex items-baseline justify-between border-t-2 border-(--np-ink) pt-2">
      <h2 className="np-meta text-[11px] text-(--np-ink)">{children}</h2>
      {aside && <span className="np-meta text-[10px] text-(--np-ink-3)">{aside}</span>}
    </div>
  )
}
