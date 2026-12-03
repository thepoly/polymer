import React from 'react'
import { Icon, PolyP } from '../Icon'
import { me, nav, type Status } from '../data'

export function PbRail({ active }: { active: string }) {
  return (
    <aside className="sticky top-0 flex h-screen w-[228px] shrink-0 flex-col bg-(--pb-black) text-white">
      <div className="flex items-center gap-3 px-6 pt-6 pb-7">
        <span className="text-(--pb-red)">
          <PolyP size={34} />
        </span>
        <span className="pb-display text-[30px]">Newsroom</span>
      </div>
      <nav className="flex-1">
        {nav.map((n) => (
          <div
            key={n.label}
            className={`pb-display relative flex cursor-pointer items-center gap-3 px-6 py-[7px] text-[23px] ${n.label === active ? 'bg-(--pb-red) text-white' : 'text-white/55 hover:text-white'}`}
          >
            {n.label}
            {'count' in n && n.count ? (
              <span className={`ml-auto font-sans text-[12px] font-bold ${n.label === active ? 'text-white' : 'text-(--pb-red)'}`}>{n.count}</span>
            ) : null}
          </div>
        ))}
      </nav>
      <div className="m-4 flex items-center gap-3 border-t border-white/15 pt-4">
        <span className="pb-display flex h-10 w-10 items-center justify-center rounded-full bg-white text-[19px] text-(--pb-black)">{me.initials}</span>
        <span className="leading-tight">
          <span className="block text-[13px] font-bold">{me.name}</span>
          <span className="block text-[11.5px] text-white/50">{me.role}</span>
        </span>
      </div>
    </aside>
  )
}

const LABELS: Record<Status, string> = {
  pitched: 'Pitched',
  drafting: 'Drafting',
  editing: 'In edit',
  copy: 'Copy',
  ready: 'Ready',
  published: 'Live',
}

export function PbStatus({ status }: { status: Status }) {
  const style =
    status === 'published'
      ? 'bg-(--pb-red) text-white'
      : status === 'ready'
        ? 'bg-(--pb-black) text-white'
        : status === 'editing' || status === 'copy'
          ? 'border-2 border-(--pb-black) text-(--pb-black)'
          : 'border-2 border-(--pb-line) text-(--pb-gray)'
  return <span className={`pb-display inline-block px-2 pt-[3px] pb-[1px] text-[15px] ${style}`}>{LABELS[status]}</span>
}

export function PbButton({ children, variant = 'black', icon }: { children: React.ReactNode; variant?: 'black' | 'red' | 'outline'; icon?: string }) {
  const v =
    variant === 'red'
      ? 'bg-(--pb-red) text-white hover:bg-(--pb-red-dark)'
      : variant === 'outline'
        ? 'border-2 border-(--pb-black) text-(--pb-black) hover:bg-(--pb-black) hover:text-white'
        : 'bg-(--pb-black) text-white hover:bg-black'
  return (
    <button className={`pb-display flex h-11 items-center gap-2 px-5 pt-1 text-[21px] ${v}`}>
      {icon && <Icon name={icon} size={18} stroke={2.2} className="-mt-1" />}
      {children}
    </button>
  )
}
