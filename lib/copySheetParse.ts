/**
 * Parses the copy desk's Google Sheet ("Copy Spreadsheet") into stories for
 * the newsroom landing page. Pure: no network, so it can be unit tested.
 * The fetching side is lib/copySheet.ts; the sheet's shape and the meaning of
 * each column are in docs/newsroom-design.md ("Copy feed").
 *
 * One tab per week, named M/D. A header row (row 3 today) names the columns;
 * each row under it is one story. The current template's columns, A to R:
 *
 *   SECTION, TITLE, LINK, NOTES/RECORDINGS, AUTHOR, PHOTO,
 *   SENIOR EDITOR + DONE (structural edit),
 *   READER + DONE (1st read), READER + DONE (2nd read),
 *   SECTION EDITOR (3rd read, a checkbox), CHANGES (every suggestion from the
 *   first three reads was read or applied), SENIOR EDITOR (one more senior
 *   editor looks it over; a name), EIC/SENIOR BOARD (final), PUBLISHED,
 *   PUSHED (held to a later issue)
 *
 * A COMMENTS column after PUSHED (older copies of the template) is ignored,
 * so the feed reads the tab with or without it.
 *
 * Column names repeat (READER, DONE, SENIOR EDITOR), and older tabs put the
 * columns in another order, so the parser reads by position and first checks
 * that the header row matches the template exactly. If it doesn't, it says so
 * rather than guessing which column is which.
 */

/** The current template's header row, columns A to R. */
export const COPY_SHEET_HEADER = [
  'SECTION',
  'TITLE',
  'LINK',
  'NOTES/RECORDINGS',
  'AUTHOR',
  'PHOTO',
  'SENIOR EDITOR',
  'DONE',
  'READER',
  'DONE',
  'READER',
  'DONE',
  'SECTION EDITOR',
  'CHANGES',
  'SENIOR EDITOR',
  'EIC/SENIOR BOARD',
  'PUBLISHED',
  'PUSHED',
] as const

const COL = {
  section: 0,
  title: 1,
  link: 2,
  notes: 3,
  author: 4,
  photo: 5,
  structuralEditor: 6,
  structuralDone: 7,
  firstReader: 8,
  firstDone: 9,
  secondReader: 10,
  secondDone: 11,
  sectionEditor: 12,
  changes: 13,
  seniorEditor: 14,
  final: 15,
  published: 16,
  pushed: 17,
} as const

/** The few fields of a Sheets API `CellData` the parser reads. */
export type SheetCell = {
  formattedValue?: string
  effectiveValue?: { boolValue?: boolean; stringValue?: string; numberValue?: number }
  hyperlink?: string
  chipRuns?: { chip?: { richLinkProperties?: { uri?: string } } }[]
  textFormatRuns?: { format?: { link?: { uri?: string } } }[]
}

export type SheetRow = { values?: SheetCell[] }

export type CopySection = 'news' | 'features' | 'opinion' | 'sports' | 'other'

/** One read: who was assigned (free text, may be several people) and whether it's ticked. */
export type CopyStep = { name: string | null; done: boolean }

export type CopyStory = {
  /** 1-based row number in the sheet, for keys and "see row 7". */
  row: number
  section: CopySection | null
  title: string
  /** The LINK cell's text (usually the Google Doc's name). */
  docTitle: string
  /** The Google Doc, when the LINK cell holds a link (a smart chip or hyperlink). */
  docUrl: string | null
  notes: string
  notesUrl: string | null
  author: string
  photo: boolean
  structural: CopyStep
  first: CopyStep
  second: CopyStep
  /** 3rd read: the section editor reads it and suggests more. */
  sectionEditor: boolean
  /** Every suggestion from the first three reads was read or applied. */
  changes: boolean
  /** One more senior editor looks it over (a name; there's no checkbox). */
  seniorEditor: string | null
  /** EIC / senior board sign-off. */
  final: boolean
  published: boolean
  /** Held to a later issue. */
  pushed: boolean
}

export type CopyParseResult =
  | { ok: true; stories: CopyStory[] }
  | { ok: false; reason: 'layout-changed'; found: string[] }

const SECTIONS: Record<string, CopySection> = {
  news: 'news',
  features: 'features',
  opinion: 'opinion',
  sports: 'sports',
  other: 'other',
}

function normalizeHeader(value: string) {
  return value.replace(/\s+/g, ' ').trim().toUpperCase()
}

function text(cell: SheetCell | undefined): string {
  return (cell?.formattedValue ?? '').trim()
}

function bool(cell: SheetCell | undefined): boolean {
  if (typeof cell?.effectiveValue?.boolValue === 'boolean') return cell.effectiveValue.boolValue
  return text(cell).toUpperCase() === 'TRUE'
}

function nameOrNull(cell: SheetCell | undefined): string | null {
  return text(cell) || null
}

/**
 * The cell's link, from a smart chip, a whole-cell hyperlink or a link on
 * part of the text. Only http(s) links are kept: anything else (a
 * `javascript:` link typed into the sheet) would be unsafe to render.
 */
export function cellLink(cell: SheetCell | undefined): string | null {
  const candidates = [
    ...(cell?.chipRuns ?? []).map((run) => run.chip?.richLinkProperties?.uri),
    cell?.hyperlink,
    ...(cell?.textFormatRuns ?? []).map((run) => run.format?.link?.uri),
  ]
  for (const candidate of candidates) {
    if (candidate && /^https?:\/\//i.test(candidate.trim())) return candidate.trim()
  }
  return null
}

/** Finds the header row among the first few rows (row 3 today). */
function findHeaderRow(rows: SheetRow[]): number {
  for (let i = 0; i < Math.min(rows.length, 6); i++) {
    const values = rows[i]?.values ?? []
    if (normalizeHeader(text(values[0])) === 'SECTION' && normalizeHeader(text(values[1])) === 'TITLE') return i
  }
  return -1
}

/**
 * @param rows  grid rows from the top of the tab (row 1 first)
 * @param firstRow  the sheet row number of `rows[0]` (1 when the range starts at A1)
 */
export function parseCopySheet(rows: SheetRow[], firstRow = 1): CopyParseResult {
  const headerIndex = findHeaderRow(rows)
  const header = headerIndex >= 0 ? (rows[headerIndex].values ?? []).map((cell) => normalizeHeader(text(cell))) : []
  const matches = headerIndex >= 0 && COPY_SHEET_HEADER.every((name, i) => header[i] === name)
  if (!matches) {
    const found = headerIndex >= 0 ? header.slice(0, COPY_SHEET_HEADER.length) : []
    return { ok: false, reason: 'layout-changed', found }
  }

  const stories: CopyStory[] = []
  for (let i = headerIndex + 1; i < rows.length; i++) {
    const v = rows[i]?.values ?? []
    const title = text(v[COL.title])
    const docTitle = text(v[COL.link])
    // The template pre-fills unticked checkboxes down the sheet; a row with no
    // title and no link is an empty slot.
    if (!title && !docTitle) continue

    const sectionValue = text(v[COL.section]).toLowerCase()
    stories.push({
      row: firstRow + i,
      section: SECTIONS[sectionValue] ?? null,
      title: title || docTitle,
      docTitle,
      docUrl: cellLink(v[COL.link]),
      notes: text(v[COL.notes]),
      notesUrl: cellLink(v[COL.notes]),
      author: text(v[COL.author]),
      photo: bool(v[COL.photo]),
      structural: { name: nameOrNull(v[COL.structuralEditor]), done: bool(v[COL.structuralDone]) },
      first: { name: nameOrNull(v[COL.firstReader]), done: bool(v[COL.firstDone]) },
      second: { name: nameOrNull(v[COL.secondReader]), done: bool(v[COL.secondDone]) },
      sectionEditor: bool(v[COL.sectionEditor]),
      changes: bool(v[COL.changes]),
      seniorEditor: nameOrNull(v[COL.seniorEditor]),
      final: bool(v[COL.final]),
      published: bool(v[COL.published]),
      pushed: bool(v[COL.pushed]),
    })
  }
  return { ok: true, stories }
}

type TabProperties = { sheetId?: number; title?: string; index?: number; hidden?: boolean }

/**
 * The week the desk is working on: the leftmost visible tab named like a date
 * ("11/30"); new weeks are added on the left, after "Template". Falls back to
 * the leftmost visible tab that isn't the template.
 */
export function pickCurrentTab<T extends TabProperties>(tabs: T[]): T | null {
  const visible = [...tabs]
    .filter((tab) => !tab.hidden && tab.title && tab.title.trim().toLowerCase() !== 'template')
    .sort((a, b) => (a.index ?? 0) - (b.index ?? 0))
  return visible.find((tab) => /^\d{1,2}\/\d{1,2}$/.test(tab.title!.trim())) ?? visible[0] ?? null
}
