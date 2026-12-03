import { describe, expect, it } from 'vitest'
import { isEditedFolder, isSkippedFolder, parseCredit, parseDay, parseShootFolder, type StaffName } from '@/lib/driveFolders'

const staff: StaffName[] = [
  { id: 1, firstName: 'Anthony', lastName: 'Santiago' },
  { id: 2, firstName: 'Meher', lastName: 'Randeria' },
  { id: 3, firstName: 'Ronan', lastName: 'Hevenor' },
  { id: 4, firstName: 'Pax', lastName: 'Young' },
  { id: 5, firstName: 'Jason', lastName: 'Romero' },
  { id: 6, firstName: 'Fee', lastName: 'MacWhinnie' },
  { id: 7, firstName: 'Eleni', lastName: 'Doughney' },
  { id: 8, firstName: 'Kyle', lastName: 'Kershaw' },
  { id: 9, firstName: 'Kyle', lastName: 'Pan' },
  { id: 10, firstName: 'Chinenye Princess', lastName: 'Urama' },
]

const names = (r: ReturnType<typeof parseShootFolder>) => (r.ok ? r.credits.map((c) => c.name) : r.reason)

describe('parseShootFolder: the rule', () => {
  it('reads "Full Name - Event - YYYY-MM-DD"', () => {
    expect(parseShootFolder('Pax Young - Army MHOC - 2026-11-28', staff)).toEqual({
      ok: true,
      convention: 'name',
      event: 'Army MHOC',
      credits: [{ userId: 4, name: 'Pax Young' }],
      takenOn: '2026-11-28',
    })
  })

  it('keeps dashes inside the event and accepts short dates', () => {
    const r = parseShootFolder('Meher Randeria - Senate - Title IX vote - 2026-10-2', staff)
    expect(r).toMatchObject({ ok: true, event: 'Senate - Title IX vote', takenOn: '2026-10-02' })
  })

  it('matches names regardless of case and spacing, including longer names', () => {
    expect(names(parseShootFolder('chinenye princess  urama - Gala - 2026-04-01', staff))).toEqual(['Chinenye Princess Urama'])
  })

  it('explains a name that is not on staff', () => {
    const r = parseShootFolder('Pat Doe - Army MHOC - 2026-11-28', staff)
    expect(r.ok).toBe(false)
    expect(r.ok ? '' : r.reason).toContain('“Pat Doe” isn’t anyone on staff')
  })
})

describe('parseShootFolder: older initials folders', () => {
  it.each([
    ['mhoc brown - as', 'mhoc brown', ['Anthony Santiago']],
    ['Army MHOC-py', 'Army MHOC', ['Pax Young']],
    ['Brown WHOC -py', 'Brown WHOC', ['Pax Young']],
    ['Brown Mhoc-kk', 'Brown Mhoc', ['Kyle Kershaw']],
    ['battle of the bands - mr rh', 'battle of the bands', ['Meher Randeria', 'Ronan Hevenor']],
    ['living tombstone - as/rh', 'living tombstone', ['Anthony Santiago', 'Ronan Hevenor']],
    ['masq ED', 'masq', ['Eleni Doughney']],
    ['MHoc OSU FMW', 'MHoc OSU', ['Fee MacWhinnie']],
    ['10/7 protests MR MT', '10/7 protests', null],
    ['pi-k - mr', 'pi-k', ['Meher Randeria']],
    ['Hilbert Football - Jason R', 'Hilbert Football', ['Jason Romero']],
  ])('%s', (folder, event, who) => {
    const r = parseShootFolder(folder, staff)
    if (who === null) {
      // MT is in the initials table but not in this test's staff list: still read, credited by name only
      expect(r).toMatchObject({ ok: true, event })
      expect(r.ok && r.credits.map((c) => [c.name, c.userId])).toEqual([['Meher Randeria', 2], ['Matthew Treanor', null]])
      return
    }
    expect(r).toMatchObject({ ok: true, convention: 'initials', event, takenOn: null })
    expect(names(r)).toEqual(who)
  })

  it.each(['edited hoc', 'my friends', 'GM WEEK', 'Stugov 4-15', 'eDuly', 'TOPOS 9-3-26 "Strangeness of Jazz"', 'Headshots 9/13', ''])('cannot read %j', (folder) => {
    expect(parseShootFolder(folder, staff).ok).toBe(false)
  })
})

describe('parseCredit', () => {
  it('reads subfolders named after a photographer', () => {
    expect(parseCredit('aj', [...staff, { id: 11, firstName: 'Audrey', lastName: 'Johnson' }])).toEqual([{ userId: 11, name: 'Audrey Johnson' }])
    expect(parseCredit('Pax Young & Meher Randeria', staff)?.map((c) => c.userId)).toEqual([4, 2])
  })

  it('refuses an ambiguous first name and initial', () => {
    expect(parseCredit('Kyle K', staff)?.map((c) => c.userId)).toEqual([8])
    expect(parseCredit('Kyle', staff)).toBeNull()
  })
})

describe('parseDay', () => {
  it('pads and validates', () => {
    expect(parseDay('2026-12-1')).toBe('2026-12-01')
    expect(parseDay('2026-02-30')).toBeNull()
    expect(parseDay('12-1-2026')).toBeNull()
  })
})

describe('edited and skipped folders', () => {
  it.each(['edited', 'Edited', 'edits', 'editeds', 'edited-kk'])('%s holds edited frames', (n) => {
    expect(isEditedFolder(n)).toBe(true)
  })
  it.each(['raw', 'raws', 'rawww', 'RAW', 'unedited', 'Unedited', 'uneditied', 'unedited - ms', 'to edit', 'To Be Edited', 'To Be Deleted'])('%s is skipped', (n) => {
    expect(isSkippedFolder(n)).toBe(true)
    expect(isEditedFolder(n)).toBe(false)
  })
  it('leaves other names alone', () => {
    expect(isEditedFolder('editorial')).toBe(false)
    expect(isSkippedFolder('aj')).toBe(false)
  })
})
