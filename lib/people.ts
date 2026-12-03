/**
 * Pure helpers for the newsroom People page (components/Newsroom/People):
 * who ranks where on the masthead, which titles someone holds today, and
 * what their public staff profile is missing.
 */

export type Position = {
  title: string | null
  startDate: string | null
  endDate: string | null
}

const SECTION_ORDER = ['news', 'features', 'opinion', 'sports']

/** Masthead order: admin, editor in chief, section editors (News, Features, Opinion, Sports), writers. */
export function roleRank(roles: readonly string[] | null | undefined, section: string | null | undefined): number {
  const r = roles ?? []
  if (r.includes('admin')) return 0
  if (r.includes('eic')) return 1
  if (r.includes('editor')) {
    const i = section ? SECTION_ORDER.indexOf(section) : -1
    return 10 + (i === -1 ? SECTION_ORDER.length : i)
  }
  return 20
}

/** Titles held on `now`: started on or before it and not yet ended. */
export function currentTitles(positions: readonly Position[], now: Date): string[] {
  const t = now.getTime()
  const titles: string[] = []
  for (const p of positions) {
    if (!p.title) continue
    if (p.startDate && new Date(p.startDate).getTime() > t) continue
    if (p.endDate && new Date(p.endDate).getTime() <= t) continue
    if (!titles.includes(p.title)) titles.push(p.title)
  }
  return titles
}

export type ProfileFacts = {
  hasPhoto: boolean
  hasOneLiner: boolean
  hasMajor: boolean
  hasBio: boolean
  hasTitle: boolean
}

/** What the public staff page would show empty, in the order the profile reads. */
export function profileGaps(f: ProfileFacts): string[] {
  const gaps: string[] = []
  if (!f.hasPhoto) gaps.push('Photo')
  if (!f.hasTitle) gaps.push('Title')
  if (!f.hasOneLiner) gaps.push('One-liner')
  if (!f.hasMajor) gaps.push('Major')
  if (!f.hasBio) gaps.push('Bio')
  return gaps
}

/** "AS" from Anthony Santiago; falls back to the email's first letter. */
export function initials(firstName: string | null | undefined, lastName: string | null | undefined, email?: string | null): string {
  const a = (firstName ?? '').trim().charAt(0)
  const b = (lastName ?? '').trim().charAt(0)
  const both = `${a}${b}`.toUpperCase()
  return both || (email ?? '?').charAt(0).toUpperCase()
}
