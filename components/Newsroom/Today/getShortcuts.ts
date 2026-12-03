import type { groupNavItems } from '@payloadcms/ui/shared'
import { EntityType } from '@payloadcms/ui/shared'
import type { SanitizedPermissions } from 'payload'
import { pickShortcuts, type Shortcut } from '@/lib/newsroomShortcuts'
import { NEWSROOM } from '../routes'

type NavGroups = ReturnType<typeof groupNavItems>

/**
 * The landing page's shortcuts for this user (lib/newsroomShortcuts.ts):
 * the fixed list, keeping only collections in their sidebar and "New …"
 * only where they may create.
 */
export function getShortcuts({
  navGroups,
  permissions,
}: {
  navGroups: NavGroups | undefined
  permissions: SanitizedPermissions | undefined
}): Shortcut[] {
  if (!navGroups) return []
  const visible = new Set(
    navGroups.flatMap((group) => group.entities.filter((e) => e.type === EntityType.collection).map((e) => e.slug)),
  )
  return pickShortcuts(
    NEWSROOM,
    (slug) => visible.has(slug),
    (slug) => Boolean(permissions?.collections?.[slug]?.create),
  )
}
