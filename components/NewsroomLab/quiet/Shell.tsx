import React from 'react'
import { Icon, PolyP } from '../Icon'
import { me, nav, SECTIONS, type Status } from '../data'

const SECTION_DOT: Record<string, string> = {
  News: '#3b6fd8',
  Features: '#c98208',
  Opinion: '#7c5bd6',
  Sports: '#2e9d5b',
}

export function sectionDot(section: string) {
  return SECTION_DOT[section] ?? '#94949a'
}

export function QiSidebar({ active }: { active: string }) {
  return (
    <aside className="sticky top-0 flex h-screen w-[232px] shrink-0 flex-col border-r border-(--qi-line) bg-(--qi-side) px-2.5 py-3">
      <div className="flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-(--qi-hover)">
        <span className="flex h-6 w-6 items-center justify-center rounded-md bg-(--qi-red) text-white">
          <PolyP size={13} />
        </span>
        <span className="text-[13px] font-semibold">The Polytechnic</span>
        <Icon name="down" size={13} className="ml-auto text-(--qi-text-3)" />
      </div>

      <div className="mt-3 flex items-center gap-2 rounded-md border border-(--qi-line) bg-white px-2 py-1.5 text-(--qi-text-3)">
        <Icon name="search" size={14} />
        <span>Search</span>
        <span className="qi-mono ml-auto rounded border border-(--qi-line) px-1 text-[10.5px]">⌘K</span>
      </div>

      <nav className="mt-4 space-y-px">
        {nav.map((n) => (
          <div
            key={n.label}
            className={`flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-[5px] ${n.label === active ? 'bg-(--qi-hover) font-medium text-(--qi-text)' : 'text-(--qi-text-2) hover:bg-(--qi-hover)'}`}
          >
            <Icon name={n.icon} size={15} className={n.label === active ? 'text-(--qi-text)' : 'text-(--qi-text-3)'} />
            {n.label}
            {'count' in n && n.count ? <span className="ml-auto text-[11.5px] text-(--qi-text-3) tabular-nums">{n.count}</span> : null}
          </div>
        ))}
      </nav>

      <div className="mt-5 px-2 text-[11.5px] font-medium text-(--qi-text-3)">Sections</div>
      <div className="mt-1 space-y-px">
        {SECTIONS.map((s) => (
          <div key={s} className="flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-[5px] text-(--qi-text-2) hover:bg-(--qi-hover)">
            <span className="ml-[3px] h-2 w-2 rounded-[3px]" style={{ background: sectionDot(s) }} />
            <span className="ml-[3px]">{s}</span>
          </div>
        ))}
      </div>

      <div className="mt-auto flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-(--qi-hover)">
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-(--qi-text) text-[10px] font-semibold text-white">{me.initials}</span>
        <span className="leading-tight">
          <span className="block text-[12.5px] font-medium">{me.name}</span>
          <span className="block text-[11px] text-(--qi-text-3)">{me.role}</span>
        </span>
      </div>
    </aside>
  )
}

/** Linear-style progress ring: how far along the story is. */
export function QiStatusIcon({ status, size = 14 }: { status: Status; size?: number }) {
  const r = 5.25
  const c = 2 * Math.PI * 2.6
  const fill: Record<Status, number> = { pitched: 0, drafting: 0.25, editing: 0.5, copy: 0.75, ready: 1, published: 1 }
  const color: Record<Status, string> = {
    pitched: 'var(--qi-text-3)',
    drafting: 'var(--qi-text-2)',
    editing: 'var(--qi-amber)',
    copy: 'var(--qi-violet)',
    ready: 'var(--qi-green)',
    published: 'var(--qi-red)',
  }
  const col = color[status]
  if (status === 'ready' || status === 'published') {
    return (
      <svg width={size} height={size} viewBox="0 0 14 14" aria-hidden="true">
        <circle cx="7" cy="7" r="6" fill={col} />
        <path d="m4.4 7.2 1.8 1.8 3.5-3.6" stroke="white" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    )
  }
  return (
    <svg width={size} height={size} viewBox="0 0 14 14" aria-hidden="true">
      <circle cx="7" cy="7" r={r} fill="none" stroke={col} strokeWidth="1.5" strokeDasharray={status === 'pitched' ? '1.6 1.6' : undefined} />
      {fill[status] > 0 && (
        <circle
          cx="7"
          cy="7"
          r="2.6"
          fill="none"
          stroke={col}
          strokeWidth="5.2"
          strokeDasharray={`${c * fill[status]} ${c}`}
          transform="rotate(-90 7 7)"
        />
      )}
    </svg>
  )
}

export function QiAvatar({ name, size = 20 }: { name: string; size?: number }) {
  const initials = name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
  const hues = [210, 150, 30, 270, 0, 190, 330]
  const hue = hues[name.length % hues.length]
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white"
      style={{ width: size, height: size, fontSize: size * 0.42, background: `hsl(${hue} 32% 52%)` }}
    >
      {initials}
    </span>
  )
}

export function QiTopbar({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="sticky top-0 z-10 flex h-12 items-center gap-3 border-b border-(--qi-line) bg-white/90 px-6 backdrop-blur">
      {children}
      <div className="ml-auto flex items-center gap-2">{right}</div>
    </div>
  )
}

export function QiButton({ children, primary, icon }: { children: React.ReactNode; primary?: boolean; icon?: string }) {
  return (
    <button
      className={`flex h-7 items-center gap-1.5 rounded-md px-2.5 text-[12.5px] font-medium ${primary ? 'bg-(--qi-text) text-white hover:bg-black' : 'border border-(--qi-line-2) bg-white text-(--qi-text) shadow-[0_1px_1px_rgba(0,0,0,0.04)] hover:bg-(--qi-side)'}`}
    >
      {icon && <Icon name={icon} size={14} />}
      {children}
    </button>
  )
}
