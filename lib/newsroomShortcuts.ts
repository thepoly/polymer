/**
 * Shortcuts on the newsroom landing page: a fixed strip, the same for
 * everyone, minus the places a person can't open (a writer has no layout
 * pages, for example).
 */

export type Shortcut = {
  key: string
  label: string
  href: string
  icon: string
}

type ShortcutSpec = {
  label: string
  /** The collection it opens. */
  slug: string
  /** True: the collection's create page (needs create permission). */
  create?: boolean
  icon: string
}

export const SHORTCUTS: ShortcutSpec[] = [
  { label: 'New article', slug: 'articles', create: true, icon: 'plus' },
  { label: 'Edit article', slug: 'articles', icon: 'doc' },
  { label: 'Media', slug: 'media', icon: 'photo' },
  { label: 'Homepage layout', slug: 'layout', icon: 'layout' },
  { label: 'News layout', slug: 'news-page-layout', icon: 'columns' },
  { label: 'Features layout', slug: 'features-page-layout', icon: 'columns' },
  { label: 'Sports layout', slug: 'sports-page-layout', icon: 'columns' },
  { label: 'Opinion layout', slug: 'opinion-page-layout', icon: 'columns' },
]

/**
 * The shortcuts this person gets, in SHORTCUTS order: `canOpen` says whether
 * a collection is in their sidebar, `canCreate` whether they may create in it.
 */
export function pickShortcuts(
  adminRoute: string,
  canOpen: (slug: string) => boolean,
  canCreate: (slug: string) => boolean,
): Shortcut[] {
  return SHORTCUTS.filter((s) => canOpen(s.slug) && (!s.create || canCreate(s.slug))).map((s) => {
    const base = `${adminRoute}/collections/${s.slug}`
    return {
      key: `${s.create ? 'new' : 'c'}:${s.slug}`,
      label: s.label,
      href: s.create ? `${base}/create` : base,
      icon: s.icon,
    }
  })
}
