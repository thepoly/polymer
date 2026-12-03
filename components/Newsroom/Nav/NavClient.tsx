'use client'

import { Hamburger, useNav, usePreferences, useWindowInfo } from '@payloadcms/ui'
import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import React, { useEffect, useLayoutEffect, useRef } from 'react'
import type { SearchPlace } from '@/lib/newsroomSearch'
import { Icon } from '../Icon'
import { SearchButton } from '../Search/SearchButton'
import { SearchPalette } from '../Search/SearchPalette'

export type NavItem = {
  slug: string
  label: string
  href: string
  icon: string
  children?: { label: string; href: string; page: string }[]
}

export type NavGroup = { label: string; items: NavItem[] }

type Props = {
  adminRoute: string
  groups: NavGroup[]
  /** Everything the search palette can jump to. */
  places: SearchPlace[]
  account: { name: string; role: string; initials: string }
}

function isUnder(pathname: string, href: string) {
  return pathname.startsWith(href) && (pathname.length === href.length || pathname[href.length] === '/')
}

/**
 * Payload remembers whether the sidebar was left open only above 1440px; at
 * 1025 to 1440px it starts closed on every load. Anthony (2026-12-02) wants
 * "open until you close it, remembered" there too. Phones and tablets
 * (1024px and below) keep Payload's behavior: the sidebar opens over the
 * page and starts closed.
 *
 * The server already renders the saved state (Payload's root layout passes
 * `navPrefs.open ?? true` as the nav's initial state), so that first value is
 * what the user wants. On these widths Payload's own effect then closes the
 * nav; a layout effect puts it back before the browser paints (no flash).
 * Clicks on the header's menu button update the wanted state, and are saved
 * here on these widths (Payload saves them itself above 1440px).
 */
function useRememberedNavOnLaptops(navOpen: boolean, setNavOpen: (open: boolean) => void) {
  const {
    breakpoints: { l: largeBreak, m: midBreak },
  } = useWindowInfo()
  const { setPreference } = usePreferences()
  const laptop = largeBreak === true && midBreak === false
  const wanted = useRef(navOpen)
  const current = useRef(navOpen)

  useLayoutEffect(() => {
    current.current = navOpen
    if (laptop && navOpen !== wanted.current) setNavOpen(wanted.current)
  }, [laptop, navOpen, setNavOpen])

  // Capture phase: runs before Payload's toggler flips the state.
  useEffect(() => {
    if (midBreak !== false) return
    const onClick = (event: MouseEvent) => {
      if (!(event.target instanceof Element) || !event.target.closest('.nav-toggler')) return
      wanted.current = !current.current
      if (laptop) void setPreference('nav', { open: wanted.current }, true)
    }
    document.addEventListener('click', onClick, true)
    return () => document.removeEventListener('click', onClick, true)
  }, [laptop, midBreak, setPreference])
}

export function NavClient({ adminRoute, groups, places, account }: Props) {
  const pathname = usePathname()
  const page = useSearchParams().get('page')
  const { hydrated, navOpen, navRef, setNavOpen, shouldAnimate } = useNav()
  useRememberedNavOnLaptops(navOpen, setNavOpen)

  // Keep Payload's `nav` classes: its template uses them for width, sticky
  // positioning and the phone slide-in.
  const className = ['nav', 'nr-nav', navOpen && 'nav--nav-open', shouldAnimate && 'nav--nav-animate', hydrated && 'nav--nav-hydrated']
    .filter(Boolean)
    .join(' ')

  return (
    <aside className={className} inert={!navOpen ? true : undefined}>
      <div className="nav__scroll nr-nav__scroll" ref={navRef}>
        <div className="nr-nav__top">
          <Link href={adminRoute} className="nr-nav__brand" prefetch={false}>
            The Polytechnic
          </Link>
          <button type="button" className="nr-nav__close" onClick={() => setNavOpen(false)} tabIndex={navOpen ? undefined : -1} aria-label="Close menu">
            <Hamburger isActive />
          </button>
        </div>

        <nav className="nr-nav__links" aria-label="Newsroom">
          <Link href={adminRoute} className={`nr-nav__link ${pathname === adminRoute ? 'nr-nav__link--active' : ''}`} prefetch={false}>
            <Icon name="home" size={15} />
            Home
          </Link>
          <SearchButton variant="nav" />

          {groups.map((group) => (
            <div key={group.label} className="nr-nav__group">
              <div className="nr-nav__group-label">{group.label}</div>
              {group.items.map((item) => {
                const childActive = Boolean(page && item.children?.some((c) => c.page === page) && isUnder(pathname, item.href))
                const active = isUnder(pathname, item.href) && !childActive
                return (
                  <React.Fragment key={item.slug}>
                    <Link href={item.href} id={`nav-${item.slug}`} className={`nr-nav__link ${active ? 'nr-nav__link--active' : ''}`} prefetch={false}>
                      <Icon name={item.icon} size={15} />
                      <span className="nr-nav__label">{item.label}</span>
                    </Link>
                    {item.children?.map((child) => (
                      <Link
                        key={child.page}
                        href={child.href}
                        className={`nr-nav__link nr-nav__link--child ${childActive && page === child.page ? 'nr-nav__link--active' : ''}`}
                        prefetch={false}
                      >
                        <span className="nr-nav__label">{child.label}</span>
                      </Link>
                    ))}
                  </React.Fragment>
                )
              })}
            </div>
          ))}
        </nav>

        <div className="nr-nav__account">
          <Link href={`${adminRoute}/account`} className="nr-nav__me" prefetch={false}>
            <span className="nr-avatar">{account.initials}</span>
            <span className="nr-nav__me-text">
              <span className="nr-nav__me-name">{account.name}</span>
              <span className="nr-nav__me-role">{account.role}</span>
            </span>
          </Link>
          <Link href={`${adminRoute}/logout`} className="nr-nav__logout" aria-label="Log out" title="Log out" prefetch={false}>
            <Icon name="logout" size={15} />
          </Link>
        </div>
      </div>
      <SearchPalette places={places} />
    </aside>
  )
}
