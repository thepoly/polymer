import Image from 'next/image'
import Link from 'next/link'
import React from 'react'
import { img } from './data'

export const DIRECTIONS = [
  { slug: 'newsprint', letter: 'A', name: 'Newsprint', blurb: 'The paper’s own type and ink, carried into the newsroom.' },
  { slug: 'quiet', letter: 'B', name: 'Quiet instrument', blurb: 'Neutral, compact, keyboard-first. Dense without noise.' },
  { slug: 'desk', letter: 'C', name: 'Production desk', blurb: 'A dark control room for production night. Color means status.' },
  { slug: 'brand', letter: 'D', name: 'Poly brand', blurb: 'Red, black and white at full volume. Big type, big moves.' },
] as const

export type DirectionSlug = (typeof DIRECTIONS)[number]['slug']

/** A sample photo from the local media folder (Payload's 640 or 1200 wide copy). */
export function Photo({
  name,
  alt = '',
  large = false,
  className,
  sizes = '320px',
}: {
  name: string
  alt?: string
  large?: boolean
  className?: string
  sizes?: string
}) {
  return (
    <span className={`relative block overflow-hidden ${className ?? ''}`}>
      <Image src={img(name, large ? '1200x798' : '640x426')} alt={alt} fill sizes={sizes} unoptimized className="object-cover" />
    </span>
  )
}

/** Floating switcher, outside every direction's look, for comparing them. */
export function LabSwitcher({ current, screen }: { current: DirectionSlug; screen: 'today' | 'story' }) {
  return (
    <nav
      aria-label="Lab directions"
      className="fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 items-center gap-1 rounded-full bg-black/85 p-1 text-[12px] text-white shadow-2xl backdrop-blur"
      style={{ fontFamily: 'system-ui, sans-serif' }}
    >
      <Link href="/newsroom-lab" className="rounded-full px-3 py-1.5 text-white/60 hover:text-white">
        Lab
      </Link>
      {DIRECTIONS.map((d) => (
        <Link
          key={d.slug}
          href={`/newsroom-lab/${d.slug}${screen === 'story' ? '/story' : ''}`}
          className={`rounded-full px-3 py-1.5 ${d.slug === current ? 'bg-white text-black' : 'text-white/80 hover:bg-white/10'}`}
        >
          {d.letter} · {d.name}
        </Link>
      ))}
      <span className="mx-1 h-4 w-px bg-white/25" />
      <Link
        href={`/newsroom-lab/${current}`}
        className={`rounded-full px-3 py-1.5 ${screen === 'today' ? 'bg-white text-black' : 'text-white/80 hover:bg-white/10'}`}
      >
        Landing
      </Link>
      <Link
        href={`/newsroom-lab/${current}/story`}
        className={`rounded-full px-3 py-1.5 ${screen === 'story' ? 'bg-white text-black' : 'text-white/80 hover:bg-white/10'}`}
      >
        Story editor
      </Link>
    </nav>
  )
}
