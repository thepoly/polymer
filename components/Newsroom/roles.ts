type RoleUser = { roles?: string[] | null; section?: string | null } | null | undefined

const SECTION_NAMES: Record<string, string> = {
  news: 'News',
  features: 'Features',
  opinion: 'Opinion',
  sports: 'Sports',
}

/** The user's highest role, in words: "Admin", "Editor in chief", "Sports editor", "Writer". */
export function roleLabel(user: RoleUser): string {
  const roles = user?.roles ?? []
  if (roles.includes('admin')) return 'Admin'
  if (roles.includes('eic')) return 'Editor in chief'
  if (roles.includes('editor')) return user?.section ? `${SECTION_NAMES[user.section] ?? user.section} editor` : 'Section editor'
  return 'Writer'
}

export function sectionName(section: string | null | undefined): string {
  if (!section) return 'No section'
  return SECTION_NAMES[section] ?? section.charAt(0).toUpperCase() + section.slice(1)
}
