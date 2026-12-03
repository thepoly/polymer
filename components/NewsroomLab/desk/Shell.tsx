import React from 'react'
import { Icon, PolyP } from '../Icon'
import { edition, me, nav, type Status } from '../data'

export const PD_STATUS: Record<Status, { color: string; label: string }> = {
  pitched: { color: 'var(--pd-text-3)', label: 'PITCHED' },
  drafting: { color: 'var(--pd-blue)', label: 'DRAFTING' },
  editing: { color: 'var(--pd-amber)', label: 'IN EDIT' },
  copy: { color: 'var(--pd-violet)', label: 'COPY DESK' },
  ready: { color: 'var(--pd-green)', label: 'READY' },
  published: { color: 'var(--pd-red)', label: 'LIVE' },
}

export const PD_SECTION: Record<string, string> = {
  News: '#5aa9ff',
  Features: '#f5b13d',
  Opinion: '#b18cff',
  Sports: '#46d68c',
}

export function PdTopbar() {
  return (
    <header className="sticky top-0 z-30 flex h-12 items-center gap-4 border-b border-(--pd-line) bg-(--pd-bg) px-4">
      <span className="flex items-center gap-2.5">
        <span className="text-(--pd-red)">
          <PolyP size={18} />
        </span>
        <span className="pd-cond text-[13px] font-semibold tracking-[0.18em]">NEWSROOM</span>
      </span>
      <span className="pd-mono text-[11px] text-(--pd-text-3)">
        VOL {edition.volume} · NO {edition.issue} · {edition.shortDate.toUpperCase()}
      </span>

      <div className="mx-auto flex items-center gap-3">
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-(--pd-red) opacity-60" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-(--pd-red)" />
        </span>
        <span className="pd-cond text-[11px] font-semibold tracking-[0.16em] text-(--pd-text-2)">TO PRESS</span>
        <span className="pd-mono text-[20px] font-medium tracking-[0.04em] tabular-nums">{edition.toPressClock}</span>
        <span className="relative h-1 w-40 overflow-hidden rounded-full bg-(--pd-line)">
          <span className="absolute inset-y-0 left-0 w-[64%] rounded-full bg-(--pd-amber)" />
        </span>
        <span className="pd-mono text-[11px] text-(--pd-text-3)">DEADLINE 23:00</span>
      </div>

      <span className="flex items-center gap-1 text-[11px] text-(--pd-text-3)">
        <span className="flex -space-x-1.5">
          {['JL', 'EM', 'SC'].map((i) => (
            <span key={i} className="pd-mono flex h-6 w-6 items-center justify-center rounded-full border-2 border-(--pd-bg) bg-(--pd-panel-2) text-[9px] text-(--pd-text)">
              {i}
            </span>
          ))}
        </span>
        <span className="ml-1">5 online</span>
      </span>
      <span className="flex h-8 w-56 items-center gap-2 rounded border border-(--pd-line) bg-(--pd-panel) px-2.5 text-(--pd-text-3)">
        <Icon name="search" size={14} /> Jump to…
        <span className="pd-mono ml-auto text-[10.5px]">⌘K</span>
      </span>
      <button className="flex h-8 items-center gap-1.5 rounded bg-(--pd-text) px-3 text-[12.5px] font-semibold text-(--pd-bg)">
        <Icon name="plus" size={14} stroke={2} /> New
      </button>
      <span className="pd-mono flex h-8 w-8 items-center justify-center rounded-full bg-(--pd-red) text-[11px] font-semibold text-white">{me.initials}</span>
    </header>
  )
}

export function PdRail({ active }: { active: string }) {
  return (
    <nav className="sticky top-12 flex h-[calc(100vh-48px)] w-14 shrink-0 flex-col items-center gap-1 border-r border-(--pd-line) bg-(--pd-bg) py-3">
      {nav.map((n) => (
        <span
          key={n.label}
          title={n.label}
          className={`relative flex h-10 w-10 cursor-pointer items-center justify-center rounded-md ${n.label === active ? 'bg-(--pd-panel-2) text-(--pd-text)' : 'text-(--pd-text-3) hover:bg-(--pd-panel) hover:text-(--pd-text-2)'}`}
        >
          {n.label === active && <span className="absolute top-2 bottom-2 -left-2 w-[3px] rounded-r bg-(--pd-red)" />}
          <Icon name={n.icon} size={18} />
          {'count' in n && n.count && n.label === 'Inbox' ? (
            <span className="pd-mono absolute top-1 right-1 rounded-sm bg-(--pd-red) px-1 text-[9px] leading-[13px] text-white">{n.count}</span>
          ) : null}
        </span>
      ))}
    </nav>
  )
}

export function PdLabel({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <span className={`pd-cond text-[10.5px] font-semibold tracking-[0.16em] text-(--pd-text-3) ${className}`}>{children}</span>
}

export function PdSectionTag({ section }: { section: string }) {
  return (
    <span className="pd-cond inline-flex items-center gap-1.5 text-[10.5px] font-semibold tracking-[0.12em]" style={{ color: PD_SECTION[section] }}>
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: PD_SECTION[section] }} />
      {section.toUpperCase()}
    </span>
  )
}
