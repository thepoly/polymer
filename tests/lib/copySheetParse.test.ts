import { describe, expect, it } from 'vitest'
import { cellLink, COPY_SHEET_HEADER, parseCopySheet, pickCurrentTab, type SheetCell, type SheetRow } from '@/lib/copySheetParse'

const t = (formattedValue: string): SheetCell => ({ formattedValue })
const b = (value: boolean): SheetCell => ({ formattedValue: value ? 'TRUE' : 'FALSE', effectiveValue: { boolValue: value } })
const chip = (text: string, uri: string): SheetCell => ({ formattedValue: text, chipRuns: [{ chip: { richLinkProperties: { uri } } }] })
const row = (...values: SheetCell[]): SheetRow => ({ values })

// Rows 1-3 of the current template: blank, group labels, column names.
const top: SheetRow[] = [
  row(),
  row(t(''), t(''), t(''), t(''), t(''), t(''), t('STRUCTURAL '), t(''), t('1ST (Done by 6:30)'), t(''), t('2ND'), t(''), t('3RD'), t(''), t(''), t('FINAL'), t('STATUS')),
  row(...COPY_SHEET_HEADER.map((h) => t(h))),
]

const emptySlot = row(t(''), t(''), t(''), t(''), t(''), b(false), t(''), b(false), t(''), b(false), t(''), b(false), b(false), b(false), t(''), b(false), b(false), b(false))

describe('parseCopySheet', () => {
  it('reads each story row by position under the template header', () => {
    const result = parseCopySheet([
      ...top,
      row(
        t('Opinion'),
        t('A Poet I will Never Forget'),
        chip('[EdOp] A poet I will never forget', 'https://docs.google.com/document/d/abc/edit?tab=t.0'),
        t(''),
        t('Andy'),
        b(false),
        t('Matthew'),
        b(true),
        t('Anthony'),
        b(true),
        t('Audrey'),
        b(true),
        b(false),
        b(false),
        t('Anisha'),
        b(true),
        b(true),
        b(false),
      ),
      emptySlot,
      emptySlot,
    ])
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.stories).toHaveLength(1)
    expect(result.stories[0]).toEqual({
      row: 4,
      section: 'opinion',
      title: 'A Poet I will Never Forget',
      docTitle: '[EdOp] A poet I will never forget',
      docUrl: 'https://docs.google.com/document/d/abc/edit?tab=t.0',
      notes: '',
      notesUrl: null,
      author: 'Andy',
      photo: false,
      structural: { name: 'Matthew', done: true },
      first: { name: 'Anthony', done: true },
      second: { name: 'Audrey', done: true },
      sectionEditor: false,
      changes: false,
      seniorEditor: 'Anisha',
      final: true,
      published: true,
      pushed: false,
    })
  })

  it('keeps a plain-text link without a URL, an unassigned structural edit, and pushed stories', () => {
    const result = parseCopySheet([
      ...top,
      row(t('Opinion'), t("Hell's Heart"), t('fsg'), t(''), t('Audrey'), b(false), t(''), b(false), t('Anyaa'), b(true), t('Anisha'), b(true), b(false), b(false), t(''), b(false), b(false), b(true)),
    ])
    if (!result.ok) throw new Error('expected ok')
    const [story] = result.stories
    expect(story.docTitle).toBe('fsg')
    expect(story.docUrl).toBeNull()
    expect(story.structural).toEqual({ name: null, done: false })
    expect(story.seniorEditor).toBeNull()
    expect(story.pushed).toBe(true)
    expect(story.published).toBe(false)
  })

  it('reads booleans from the formatted value when there is no effective value, and maps unknown sections to null', () => {
    const result = parseCopySheet([...top, row(t('None'), t('Untitled pitch'), t(''), t(''), t('Riley'), t('TRUE'))])
    if (!result.ok) throw new Error('expected ok')
    expect(result.stories[0].section).toBeNull()
    expect(result.stories[0].photo).toBe(true)
    expect(result.stories[0].first).toEqual({ name: null, done: false })
  })

  it('uses the link text as the title when the title cell is empty', () => {
    const result = parseCopySheet([...top, row(t('News'), t(''), chip('[news] enrollment', 'https://docs.google.com/document/d/x'))])
    if (!result.ok) throw new Error('expected ok')
    expect(result.stories[0].title).toBe('[news] enrollment')
  })

  it('numbers rows from the range start', () => {
    const result = parseCopySheet([top[2], row(t('News'), t('Finances'))], 3)
    if (!result.ok) throw new Error('expected ok')
    expect(result.stories[0].row).toBe(4)
  })

  it('refuses an older layout instead of guessing (the 9/21 tab)', () => {
    const old = ['SECTION', 'TITLE', 'LINK', 'Links to NOTES/RECORDINGS', 'AUTHOR', 'READER', 'DONE', 'READER', 'DONE', 'CHANGES', 'PHOTO', 'SECTION EDITOR (WAGTAIL)', 'EIC/SENIOR BOARD', 'PUBLISHED', 'COMMENTS']
    const result = parseCopySheet([row(), row(), row(...old.map((h) => t(h))), row(t('Opinion'), t('Dream Teams'))])
    expect(result).toEqual({ ok: false, reason: 'layout-changed', found: old.map((h) => h.toUpperCase()) })
  })

  it('refuses a tab with no header row', () => {
    expect(parseCopySheet([row(t('hello'))])).toEqual({ ok: false, reason: 'layout-changed', found: [] })
  })
})

describe('cellLink', () => {
  it('takes chip, hyperlink or text-run links, http(s) only', () => {
    expect(cellLink(chip('doc', 'https://docs.google.com/document/d/1'))).toBe('https://docs.google.com/document/d/1')
    expect(cellLink({ formattedValue: 'x', hyperlink: 'http://example.com' })).toBe('http://example.com')
    expect(cellLink({ formattedValue: 'x', textFormatRuns: [{}, { format: { link: { uri: 'https://a.b/c' } } }] })).toBe('https://a.b/c')
    expect(cellLink({ formattedValue: 'x', hyperlink: 'javascript:alert(1)' })).toBeNull()
    expect(cellLink(undefined)).toBeNull()
  })
})

describe('pickCurrentTab', () => {
  it('takes the leftmost visible dated tab after the template', () => {
    const tabs = [
      { title: '4/20', index: 15 },
      { title: '11/16', index: 2 },
      { title: 'Template', index: 0 },
      { title: '11/30', index: 1 },
    ]
    expect(pickCurrentTab(tabs)?.title).toBe('11/30')
  })

  it('skips hidden tabs and undated copies, falling back to the leftmost non-template tab', () => {
    expect(pickCurrentTab([{ title: 'Template', index: 0 }, { title: 'Copy of Template', index: 1 }, { title: '12/7', index: 2, hidden: true }, { title: '11/30', index: 3 }])?.title).toBe('11/30')
    expect(pickCurrentTab([{ title: 'Template', index: 0 }, { title: 'copy 4/26', index: 1 }])?.title).toBe('copy 4/26')
    expect(pickCurrentTab([{ title: 'Template', index: 0 }])).toBeNull()
  })
})

describe('parseCopySheet with a Comments column', () => {
  it('still reads a tab that keeps COMMENTS after PUSHED', () => {
    const withComments = [row(), top[1], row(...[...COPY_SHEET_HEADER, 'COMMENTS'].map((h) => t(h))), row(t('News'), t('A story'))]
    const result = parseCopySheet(withComments)
    expect(result.ok).toBe(true)
    if (result.ok) expect(result.stories.map((s) => s.title)).toEqual(['A story'])
  })
})
