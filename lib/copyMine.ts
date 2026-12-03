/**
 * "Yours" on the copy feed: which stories on the copy desk's sheet involve
 * the signed-in person, and which reads are waiting on them. Pure, so it can
 * be unit tested; the sheet's shape is in lib/copySheetParse.ts.
 *
 * The sheet holds names as free text, usually first names, sometimes several
 * in one cell ("Anthony, Maya", "Maya & Anthony", "Anthony S."). A name in a
 * cell is the person when its first word is their first name and, if it has
 * a second word, that word starts their last name ("Anthony S." and
 * "Anthony Santiago" match Anthony Santiago; "Anthony Ruiz" doesn't). Two
 * people with the same first name both match a bare first name: the sheet
 * can't tell them apart either.
 *
 * Section editors also own the 3rd read (a checkbox, no name) of every story
 * in their section.
 */
import type { CopySection, CopyStory } from './copySheetParse'

export type CopyPerson = {
  firstName: string | null | undefined
  lastName?: string | null
  /** The section a section editor edits (null for everyone else). */
  editsSection?: CopySection | null
}

/** One part a person plays on a story. `waiting` = it's theirs to do and not done. */
export type CopyPart = {
  step: 'author' | 'structural' | 'first' | 'second' | 'third' | 'senior'
  waiting: boolean
}

function fold(value: string) {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s'-]/g, ' ')
    .trim()
}

/** The separate names in a cell: "Anthony, Maya & Sam" → three. */
export function namesInCell(cell: string | null | undefined): string[] {
  if (!cell) return []
  return cell
    .split(/,|&|\/|\+|;|\band\b/i)
    .map((part) => part.trim())
    .filter(Boolean)
}

/** Whether a cell names this person (see the file comment for the rule). */
export function cellNames(cell: string | null | undefined, person: CopyPerson): boolean {
  const first = fold(person.firstName ?? '')
  if (!first) return false
  const last = fold(person.lastName ?? '')
  return namesInCell(cell).some((name) => {
    const words = fold(name).split(/\s+/).filter(Boolean)
    if (words[0] !== first) return false
    if (words.length === 1) return true
    return Boolean(last) && last.startsWith(words[1])
  })
}

/** The parts this person plays on a story, in the sheet's column order. */
export function partsFor(story: CopyStory, person: CopyPerson): CopyPart[] {
  // Published or held stories don't wait on anyone.
  const live = !story.published && !story.pushed
  const parts: CopyPart[] = []
  if (cellNames(story.author, person)) parts.push({ step: 'author', waiting: false })
  if (cellNames(story.structural.name, person)) parts.push({ step: 'structural', waiting: live && !story.structural.done })
  if (cellNames(story.first.name, person)) parts.push({ step: 'first', waiting: live && !story.first.done })
  if (cellNames(story.second.name, person)) parts.push({ step: 'second', waiting: live && !story.second.done })
  // The 3rd read comes after the first two, so it waits on the section editor only once both are ticked.
  if (person.editsSection && story.section === person.editsSection) {
    parts.push({ step: 'third', waiting: live && !story.sectionEditor && story.first.done && story.second.done })
  }
  if (cellNames(story.seniorEditor, person)) parts.push({ step: 'senior', waiting: false })
  return parts
}

export type CopyMine = {
  /** Sheet rows this person is on, by `story.row`. */
  rows: Map<number, CopyPart[]>
  /** Reads waiting on them across the sheet. */
  waiting: number
}

export function mineOnBoard(stories: CopyStory[], person: CopyPerson): CopyMine {
  const rows = new Map<number, CopyPart[]>()
  let waiting = 0
  for (const story of stories) {
    const parts = partsFor(story, person)
    if (parts.length === 0) continue
    rows.set(story.row, parts)
    waiting += parts.filter((p) => p.waiting).length
  }
  return { rows, waiting }
}
