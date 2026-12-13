import type { Access } from 'payload'

type Person = { roles?: string[] | null; section?: string | null } | null | undefined

const isSenior = (user: Person) => Boolean(user?.roles?.some((role) => role === 'admin' || role === 'eic'))

/** Whether someone may arrange a section's page: senior editors, and that section's own editor. */
export function arrangesPage(user: Person, section: string): boolean {
  return isSenior(user) || Boolean(user?.roles?.includes('editor') && user.section === section)
}

/** Whether someone may save the homepage's layout at all. A section's editor changes only their section's part of it. */
export function arrangesHomepage(user: Person): boolean {
  return isSenior(user) || Boolean(user?.roles?.includes('editor') && user.section)
}

export const pageAccess = (section: string): Access => ({ req }) => arrangesPage(req.user as Person, section)
export const homepageAccess: Access = ({ req }) => arrangesHomepage(req.user as Person)
