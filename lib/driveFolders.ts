/**
 * Reading the Photos shared drive's folder names (pure; the Drive import
 * uses it, tests pin it).
 *
 * Layout: Photos / <year> / <issue date> / <shoot> / edited / <frames>
 *
 * Shoot folders are named "Full Name - Event - YYYY-MM-DD", one folder per
 * photographer per shoot. Folders from before that rule end in the
 * photographer's initials ("mhoc brown - as", "Army MHOC-py", "masq ED",
 * "battle of the bands - mr rh"); OLD_INITIALS says who those are. A shoot
 * shared by several people may keep each one's frames in a subfolder named
 * after them ("aj", "mr / edited"); `parseCredit` reads those.
 *
 * Only edited frames are imported: the `edited` subfolder (or `Edited`,
 * `edits`, `editeds`, `edited-kk`), never `raw` / `unedited`.
 */

export type StaffName = { id: number; firstName: string; lastName: string }

export type Credit = { userId: number | null; name: string }

export type ParsedShoot =
  | { ok: true; convention: 'name' | 'initials'; event: string; credits: Credit[]; takenOn: string | null }
  | { ok: false; reason: string }

/** Initials used in folder names before the "Full Name - Event - Date" rule, confirmed by Anthony. */
export const OLD_INITIALS: Record<string, string> = {
  as: 'Anthony Santiago',
  mr: 'Meher Randeria',
  kk: 'Kyle Kershaw',
  rs: 'Riley Sobel',
  rh: 'Ronan Hevenor',
  mt: 'Matthew Treanor',
  py: 'Pax Young',
  px: 'Pax Young',
  aj: 'Audrey Johnson',
  jr: 'Jason Romero',
  fmw: 'Fee MacWhinnie',
  ms: 'Moiz Steenhuis',
  ss: 'Shah Sheikh',
  ed: 'Eleni Doughney',
  az: 'Anna Zuniga',
  dm: 'Devyn Martin',
  rg: 'Ryan Gibeau',
}

export const NAMING_RULE = 'Full Name - Event - YYYY-MM-DD'

const norm = (s: string) => s.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim()

/** "2026-12-1" or "2026-12-01" → "2026-12-01"; anything else → null. */
export function parseDay(text: string): string | null {
  const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(text.trim())
  if (!m) return null
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])]
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return null
  const date = new Date(Date.UTC(y, mo - 1, d))
  if (date.getUTCMonth() !== mo - 1) return null
  return `${m[1]}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`
}

function findStaff(name: string, staff: StaffName[]): StaffName | null {
  const n = norm(name)
  return staff.find((s) => norm(`${s.firstName} ${s.lastName}`) === n) ?? null
}

/**
 * One credit token: a full staff name, old initials ("as", "FMW"), or a first
 * name and last initial ("Jason R"). Null when it isn't any of those.
 */
function creditFor(token: string, staff: StaffName[]): Credit | null {
  const t = token.trim()
  if (!t) return null
  const byName = findStaff(t, staff)
  if (byName) return { userId: byName.id, name: `${byName.firstName} ${byName.lastName}` }
  const initials = OLD_INITIALS[t.toLowerCase()]
  if (initials && /^[a-z]{2,3}$/i.test(t)) {
    const s = findStaff(initials, staff)
    return { userId: s?.id ?? null, name: s ? `${s.firstName} ${s.lastName}` : initials }
  }
  const firstLast = /^([A-Za-z'-]+)\s+([A-Za-z])\.?$/.exec(t)
  if (firstLast) {
    const matches = staff.filter((s) => norm(s.firstName) === norm(firstLast[1]) && norm(s.lastName).startsWith(firstLast[2].toLowerCase()))
    if (matches.length === 1) return { userId: matches[0].id, name: `${matches[0].firstName} ${matches[0].lastName}` }
  }
  return null
}

/**
 * Who a credit text names: "as", "mr rh", "as/rh", "Pax Young & Meher Randeria",
 * "Jason R". Null unless every part is someone.
 */
export function parseCredit(text: string, staff: StaffName[]): Credit[] | null {
  const t = text.trim()
  if (!t) return null
  const whole = creditFor(t, staff)
  if (whole) return [whole]
  // Several people: split on &, "and", commas and slashes, then on spaces for initials
  const parts = t.split(/\s*(?:&|\band\b|,|\/)\s*/i).filter(Boolean)
  const credits: Credit[] = []
  for (const part of parts) {
    const one = creditFor(part, staff)
    if (one) {
      credits.push(one)
      continue
    }
    const words = part.split(/\s+/)
    if (!words.every((w) => /^[a-z]{2,3}$/i.test(w) && OLD_INITIALS[w.toLowerCase()])) return null
    for (const w of words) credits.push(creditFor(w, staff)!)
  }
  const seen = new Set<string>()
  return credits.filter((c) => (seen.has(c.name) ? false : (seen.add(c.name), true)))
}

function tidyEvent(event: string): string {
  return event.replace(/\s+/g, ' ').replace(/^[\s\-–—]+|[\s\-–—]+$/g, '').trim()
}

/** A shoot folder's name → photographer(s), event and day taken, or why it can't be read. */
export function parseShootFolder(name: string, staff: StaffName[]): ParsedShoot {
  const raw = name.replace(/\s+/g, ' ').trim()
  const fail = (reason: string): ParsedShoot => ({ ok: false, reason })
  if (!raw) return fail('The folder has no name.')

  // The rule: "Full Name - Event - YYYY-MM-DD" (the event may itself contain " - ")
  const parts = raw.split(/\s+[-–—]\s+/)
  if (parts.length >= 3) {
    const takenOn = parseDay(parts[parts.length - 1])
    const credits = parseCredit(parts[0], staff)
    if (takenOn && credits && credits.every((c) => c.userId !== null)) {
      return { ok: true, convention: 'name', event: tidyEvent(parts.slice(1, -1).join(' - ')), credits, takenOn }
    }
    if (takenOn && !credits) return fail(`“${parts[0]}” isn’t anyone on staff. Use their full name as it appears on the staff page.`)
  }

  // Older folders: "event - as", "event-as", "event -as", "event - mr rh", "event - as/rh"
  const dash = /^(.*\S)\s*[-–—]\s*([^-–—]+)$/.exec(raw)
  if (dash) {
    const credits = parseCredit(dash[2], staff)
    if (credits) return { ok: true, convention: 'initials', event: tidyEvent(dash[1]), credits, takenOn: null }
  }

  // "masq ED", "MHoc OSU FMW", "battle of the bands mr rh": initials at the end
  const words = raw.split(' ')
  const tail: string[] = []
  while (words.length > 1 && /^[a-z]{2,3}$/i.test(words[words.length - 1]) && OLD_INITIALS[words[words.length - 1].toLowerCase()]) {
    tail.unshift(words.pop()!)
  }
  if (tail.length > 0) {
    const credits = parseCredit(tail.join(' '), staff)
    if (credits) return { ok: true, convention: 'initials', event: tidyEvent(words.join(' ')), credits, takenOn: null }
  }

  return fail(`No photographer in the name. Rename it “${NAMING_RULE}”.`)
}

/** The subfolder that holds edited frames: "edited", "Edited", "edits", "editeds", "edited-kk". */
export function isEditedFolder(name: string): boolean {
  return /^edit(?:ed|s|eds)?(?:[\s_-].*)?$/i.test(name.trim())
}

/** Folders whose frames are never imported: raw and unedited camera files, and the to-do piles. */
export function isSkippedFolder(name: string): boolean {
  return /^(?:raws?w*|unedit(?:i?ed)?|to[\s_-]?(?:be[\s_-])?(?:edit(?:ed)?|deleted?))(?:\b|[\s_-]|$)/i.test(name.trim())
}

/** The issue a folder sits in: its parent's name as a date ("2026-12-1" → "2026-12-01"). */
export const issueDay = parseDay
