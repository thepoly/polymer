import { EntityType, groupNavItems } from '@payloadcms/ui/shared'
import type { ServerProps, StaticLabel } from 'payload'
import React from 'react'
import { ENTITY_ICON } from '../Icon'
import { roleLabel } from '../roles'
import { NEWSROOM } from '../routes'
import type { SearchPlace } from '@/lib/newsroomSearch'
import { NavClient, type NavGroup } from './NavClient'

/**
 * The newsroom sidebar (replaces Payload's default Nav).
 *
 * Shows the same collections and globals Payload would, grouped the same way
 * and filtered by the same permissions (`visibleEntities` + groupNavItems).
 * The Senate / Executive Board editors sit under News Layout, as the old
 * NewsLayoutNavDropdown arrow did.
 */
export async function Nav(props: ServerProps) {
  const { i18n, payload, permissions, user, visibleEntities } = props
  if (!payload?.config || !permissions || !visibleEntities) return null

  const adminRoute = NEWSROOM
  const groups = groupNavItems(
    [
      ...payload.config.collections
        .filter(({ slug }) => visibleEntities.collections.includes(slug))
        .map((entity) => ({ type: EntityType.collection as const, entity })),
      ...payload.config.globals
        .filter(({ slug }) => visibleEntities.globals.includes(slug))
        .map((entity) => ({ type: EntityType.global as const, entity })),
    ],
    permissions,
    i18n,
  )

  let newsLayoutHref: string | null = null
  if (visibleEntities.collections.includes('news-page-layout')) {
    const found = await payload.find({ collection: 'news-page-layout', limit: 1, depth: 0, select: { name: true } })
    newsLayoutHref = `${adminRoute}/collections/news-page-layout/${found.docs[0]?.id ?? 'create'}`
  }

  const navGroups: NavGroup[] = groups.map((group) => ({
    label: group.label,
    items: group.entities.map((entity) => {
      const isCollection = entity.type === EntityType.collection
      const href = `${adminRoute}/${isCollection ? 'collections' : 'globals'}/${entity.slug}`
      return {
        slug: entity.slug,
        label: labelText(entity.label, i18n.language),
        href,
        icon: ENTITY_ICON[entity.slug] ?? 'doc',
        children:
          entity.slug === 'news-page-layout' && newsLayoutHref
            ? [
                { label: 'Senate page', href: `${newsLayoutHref}?page=senate`, page: 'senate' },
                { label: 'Executive Board page', href: `${newsLayoutHref}?page=executive-board`, page: 'executive-board' },
              ]
            : undefined,
      }
    }),
  }))

  const places = searchPlaces(adminRoute, navGroups, (slug) => Boolean(permissions.collections?.[slug]?.create))

  const u = user as unknown as { firstName?: string | null; lastName?: string | null; email?: string; roles?: string[] | null; section?: string | null } | undefined
  const name = [u?.firstName, u?.lastName].filter(Boolean).join(' ') || u?.email || 'Signed in'

  return (
    <NavClient
      adminRoute={adminRoute}
      groups={navGroups}
      places={places}
      account={{ name, role: roleLabel(u), initials: initialsOf(name) }}
    />
  )
}

/** Ways to create something, offered first in the search palette when allowed. */
const CREATE_PLACES: { slug: string; label: string; icon: string }[] = [
  { slug: 'articles', label: 'New article', icon: 'plus' },
  { slug: 'live-articles', label: 'New live blog', icon: 'plus' },
  { slug: 'media', label: 'Upload a photo', icon: 'plus' },
]

/** Every page in the sidebar (and the create pages above) for the search palette. */
function searchPlaces(adminRoute: string, groups: NavGroup[], canCreate: (slug: string) => boolean): SearchPlace[] {
  const inNav = new Set(groups.flatMap((g) => g.items.map((i) => i.slug)))
  return [
    ...CREATE_PLACES.filter((c) => inNav.has(c.slug) && canCreate(c.slug)).map((c) => ({
      label: c.label,
      href: `${adminRoute}/collections/${c.slug}/create`,
      icon: c.icon,
    })),
    { label: 'Home', href: adminRoute, icon: 'home', hint: 'Copy desk' },
    ...groups.flatMap((group) =>
      group.items.flatMap((item) => [
        { label: item.label, href: item.href, icon: item.icon, hint: group.label },
        ...(item.children ?? []).map((child) => ({ label: child.label, href: child.href, icon: 'columns', hint: item.label })),
      ]),
    ),
    { label: 'Your account', href: `${adminRoute}/account`, icon: 'people' },
  ]
}

/** A collection's label is a string or a per-language object. */
function labelText(label: StaticLabel, language: string): string {
  if (typeof label === 'string') return label
  return label[language] ?? label.en ?? Object.values(label)[0] ?? ''
}

function initialsOf(name: string) {
  return name
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
}
