import { describe, expect, it } from 'vitest'
import { cellNames, mineOnBoard, namesInCell, partsFor, type CopyPerson } from '@/lib/copyMine'
import type { CopyStory } from '@/lib/copySheetParse'

const anthony: CopyPerson = { firstName: 'Anthony', lastName: 'Santiago' }

function story(over: Partial<CopyStory> = {}): CopyStory {
  return {
    row: 4,
    section: 'news',
    title: 'Senate budget',
    docTitle: '',
    docUrl: null,
    notes: '',
    notesUrl: null,
    author: '',
    photo: false,
    structural: { name: null, done: false },
    first: { name: null, done: false },
    second: { name: null, done: false },
    sectionEditor: false,
    changes: false,
    seniorEditor: null,
    final: false,
    published: false,
    pushed: false,
    ...over,
  }
}

describe('namesInCell', () => {
  it('splits on commas, ampersands, slashes, plus and "and"', () => {
    expect(namesInCell('Anthony, Maya & Sam / Lee + Kim and Jo')).toEqual(['Anthony', 'Maya', 'Sam', 'Lee', 'Kim', 'Jo'])
    expect(namesInCell('')).toEqual([])
    expect(namesInCell(null)).toEqual([])
  })
  it('keeps names containing "and" whole', () => {
    expect(namesInCell('Andrea, Sandy')).toEqual(['Andrea', 'Sandy'])
  })
})

describe('cellNames', () => {
  it('matches a bare first name, any case, among several', () => {
    expect(cellNames('anthony', anthony)).toBe(true)
    expect(cellNames('Maya, Anthony', anthony)).toBe(true)
    expect(cellNames('Maya', anthony)).toBe(false)
  })
  it('needs the second word to start the last name', () => {
    expect(cellNames('Anthony S.', anthony)).toBe(true)
    expect(cellNames('Anthony Santiago', anthony)).toBe(true)
    expect(cellNames('Anthony Ruiz', anthony)).toBe(false)
  })
  it('ignores accents and never matches a person without a first name', () => {
    expect(cellNames('José', { firstName: 'Jose' })).toBe(true)
    expect(cellNames('Anthony', { firstName: '' })).toBe(false)
  })
  it('does not match a longer first name that starts the same', () => {
    expect(cellNames('Anthonya', anthony)).toBe(false)
    expect(cellNames('Editorial Board', anthony)).toBe(false)
  })
})

describe('partsFor', () => {
  it('lists each part in column order, waiting only where unticked', () => {
    const s = story({
      author: 'Anthony',
      structural: { name: 'Anthony', done: true },
      first: { name: 'Anthony', done: false },
      second: { name: 'Maya', done: false },
      seniorEditor: 'Anthony',
    })
    expect(partsFor(s, anthony)).toEqual([
      { step: 'author', waiting: false },
      { step: 'structural', waiting: false },
      { step: 'first', waiting: true },
      { step: 'senior', waiting: false },
    ])
  })
  it('nothing waits on a published or held story', () => {
    expect(partsFor(story({ first: { name: 'Anthony', done: false }, published: true }), anthony)).toEqual([{ step: 'first', waiting: false }])
    expect(partsFor(story({ first: { name: 'Anthony', done: false }, pushed: true }), anthony)).toEqual([{ step: 'first', waiting: false }])
  })
  it('gives a section editor the 3rd read of their section, waiting once the first two are ticked', () => {
    const editor: CopyPerson = { ...anthony, editsSection: 'news' }
    expect(partsFor(story(), editor)).toEqual([{ step: 'third', waiting: false }])
    const read = story({ first: { name: 'Maya', done: true }, second: { name: 'Sam', done: true } })
    expect(partsFor(read, editor)).toEqual([{ step: 'third', waiting: true }])
    expect(partsFor({ ...read, sectionEditor: true }, editor)).toEqual([{ step: 'third', waiting: false }])
    expect(partsFor(story({ section: 'sports' }), editor)).toEqual([])
  })
})

describe('mineOnBoard', () => {
  it('collects the rows and counts the waiting reads', () => {
    const mine = mineOnBoard(
      [
        story({ row: 4, first: { name: 'Anthony', done: false } }),
        story({ row: 5, author: 'Maya' }),
        story({ row: 6, second: { name: 'Maya, Anthony', done: false }, structural: { name: 'Anthony', done: false } }),
      ],
      anthony,
    )
    expect([...mine.rows.keys()]).toEqual([4, 6])
    expect(mine.waiting).toBe(3)
  })
})
