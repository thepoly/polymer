import { describe, expect, it } from 'vitest'
import { currentTitles, initials, profileGaps, roleRank } from '@/lib/people'

describe('roleRank', () => {
  it('orders the masthead: admin, EIC, section editors by section, writers', () => {
    const ranks = [
      roleRank(['writer'], null),
      roleRank(['editor'], 'sports'),
      roleRank(['editor'], 'news'),
      roleRank(['eic'], null),
      roleRank(['admin', 'writer'], null),
      roleRank(['editor'], 'opinion'),
      roleRank(['editor'], null),
    ]
    expect([...ranks].sort((a, b) => a - b)).toEqual([
      roleRank(['admin'], null),
      roleRank(['eic'], null),
      roleRank(['editor'], 'news'),
      roleRank(['editor'], 'opinion'),
      roleRank(['editor'], 'sports'),
      roleRank(['editor'], null),
      roleRank(['writer'], null),
    ])
  })

  it('treats no roles as a writer', () => {
    expect(roleRank(null, null)).toBe(roleRank(['writer'], null))
  })
})

describe('currentTitles', () => {
  const now = new Date('2026-12-03T12:00:00Z')

  it('keeps titles that have started and not ended', () => {
    expect(
      currentTitles(
        [
          { title: 'Staff Writer', startDate: '2025-09-01T00:00:00Z', endDate: '2026-04-30T00:00:00Z' },
          { title: 'Sports Editor', startDate: '2026-05-01T00:00:00Z', endDate: null },
          { title: 'Copy Editor', startDate: '2026-09-01T00:00:00Z', endDate: '2027-04-30T00:00:00Z' },
          { title: 'Managing Editor', startDate: '2027-01-01T00:00:00Z', endDate: null },
        ],
        now,
      ),
    ).toEqual(['Sports Editor', 'Copy Editor'])
  })

  it('skips untitled rows and repeats', () => {
    expect(
      currentTitles(
        [
          { title: null, startDate: '2026-01-01T00:00:00Z', endDate: null },
          { title: 'Photographer', startDate: '2026-01-01T00:00:00Z', endDate: null },
          { title: 'Photographer', startDate: '2026-02-01T00:00:00Z', endDate: null },
        ],
        now,
      ),
    ).toEqual(['Photographer'])
  })
})

describe('profileGaps', () => {
  it('lists what is missing in profile order', () => {
    expect(profileGaps({ hasPhoto: false, hasTitle: true, hasOneLiner: false, hasMajor: true, hasBio: false })).toEqual(['Photo', 'One-liner', 'Bio'])
  })

  it('is empty for a complete profile', () => {
    expect(profileGaps({ hasPhoto: true, hasTitle: true, hasOneLiner: true, hasMajor: true, hasBio: true })).toEqual([])
  })
})

describe('initials', () => {
  it('uses first and last name, else the email', () => {
    expect(initials('Anthony', 'Santiago')).toBe('AS')
    expect(initials('', '', 'pat@rpi.edu')).toBe('P')
  })
})
