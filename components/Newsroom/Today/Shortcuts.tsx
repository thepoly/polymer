import Link from 'next/link'
import React from 'react'
import type { Shortcut } from '@/lib/newsroomShortcuts'
import { Icon } from '../Icon'

/**
 * A strip of shortcuts (lib/newsroomShortcuts.ts), above the copy feed.
 * Square cells sharing one border, no heading. One row, or two on narrower
 * pages (newsroom.css, .nr-shortcuts--many).
 */
export function Shortcuts({ shortcuts }: { shortcuts: Shortcut[] }) {
  if (shortcuts.length === 0) return null
  return (
    <nav
      className={`nr-shortcuts ${shortcuts.length >= 6 ? 'nr-shortcuts--many' : ''}`}
      aria-label="Shortcuts"
      style={{ '--nr-shortcut-count': shortcuts.length, '--nr-shortcut-half': Math.ceil(shortcuts.length / 2) } as React.CSSProperties}
    >
      {shortcuts.map((s) => (
        <Link key={s.key} href={s.href} className="nr-shortcuts__item" prefetch={false}>
          <Icon name={s.icon} size={15} />
          <span className="nr-shortcuts__label">{s.label}</span>
        </Link>
      ))}
    </nav>
  )
}
