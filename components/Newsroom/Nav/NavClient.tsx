'use client'

import { Hamburger, useNav } from '@payloadcms/ui'
import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import React from 'react'
import { Icon, PolyP } from '../Icon'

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
  account: { name: string; role: string; initials: string }
}

function isUnder(pathname: string, href: string) {
  return pathname.startsWith(href) && (pathname.length === href.length || pathname[href.length] === '/')
}

export function NavClient({ adminRoute, groups, account }: Props) {
  const pathname = usePathname()
  const page = useSearchParams().get('page')
  const { hydrated, navOpen, navRef, setNavOpen, shouldAnimate } = useNav()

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
            <span className="nr-nav__brand-mark">
              <PolyP size={13} />
            </span>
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
    </aside>
  )
}
