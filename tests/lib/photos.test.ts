import { describe, expect, it } from 'vitest'
import { fileSizeText, groupByShoot, parsePhotoQuery, photoQueryString, searchWords } from '@/lib/photos'

describe('parsePhotoQuery', () => {
  it('defaults to every upload, page 1', () => {
    expect(parsePhotoQuery({})).toEqual({ tab: 'uploads', q: '', who: 'all', need: 'all', page: 1 })
  })

  it('reads filters and ignores junk', () => {
    expect(parsePhotoQuery({ q: ' hockey ', who: '12', need: 'credit', page: '3' })).toEqual({ tab: 'uploads', q: 'hockey', who: 12, need: 'credit', page: 3 })
    expect(parsePhotoQuery({ who: 'me', need: 'nope', page: '-4' })).toMatchObject({ who: 'me', need: 'all', page: 1 })
    expect(parsePhotoQuery(new URLSearchParams('who=abc&page=x'))).toMatchObject({ who: 'all', page: 1 })
  })

  it('has no needs filter on the old site', () => {
    expect(parsePhotoQuery({ tab: 'archive', need: 'unused' })).toMatchObject({ tab: 'archive', need: 'all' })
  })
})

describe('photoQueryString', () => {
  const q = parsePhotoQuery({ q: 'yale', who: '4', page: '3' })

  it('goes back to page 1 when a filter changes', () => {
    expect(photoQueryString(q, { need: 'caption' })).toBe('?q=yale&who=4&need=caption')
  })

  it('keeps the filters when paging', () => {
    expect(photoQueryString(q, { page: 4 })).toBe('?q=yale&who=4&page=4')
  })

  it('is empty for the default view', () => {
    expect(photoQueryString(parsePhotoQuery({}))).toBe('')
  })
})

describe('searchWords', () => {
  it('splits, lowercases and strips LIKE wildcards', () => {
    expect(searchWords('  Army  MHOC 50%_ ')).toEqual(['army', 'mhoc', '50'])
  })
})

describe('fileSizeText', () => {
  it('reads like a file browser', () => {
    expect(fileSizeText(13_237_343)).toBe('13 MB')
    expect(fileSizeText(2_400_000)).toBe('2.4 MB')
    expect(fileSizeText(860_000)).toBe('860 KB')
    expect(fileSizeText(null)).toBe('')
  })
})

describe('groupByShoot', () => {
  it('groups runs of one shoot and names the photographer only when it is one person', () => {
    const groups = groupByShoot([
      { shoot: 'Army MHOC', creditName: 'Pax Young' },
      { shoot: 'Army MHOC', creditName: 'Pax Young' },
      { shoot: 'Battle of the Bands', creditName: 'Meher Randeria' },
      { shoot: 'Battle of the Bands', creditName: 'Ronan Hevenor' },
      { shoot: null, creditName: null },
    ])
    expect(groups.map((g) => [g.shoot, g.creditName, g.photos.length])).toEqual([
      ['Army MHOC', 'Pax Young', 2],
      ['Battle of the Bands', null, 2],
      [null, null, 1],
    ])
  })
})
