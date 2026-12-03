import { describe, expect, it } from 'vitest'
import { cleanQuery, rankPlaces, slugFromQuery, type SearchPlace } from '@/lib/newsroomSearch'

const place = (label: string, hint?: string): SearchPlace => ({ label, href: `/newsroom/${label}`, icon: 'doc', hint })
const places = [place('Articles'), place('Live Articles'), place('Media'), place('Features Page Layout'), place('Layout', 'Homepage'), place('Senate page', 'News Layout')]

describe('rankPlaces', () => {
  it('keeps every place in sidebar order for an empty query', () => {
    expect(rankPlaces('  ', places)).toEqual(places)
  })
  it('puts the whole label first, then label starts, then word starts, then anywhere', () => {
    expect(rankPlaces('articles', places).map((p) => p.label)).toEqual(['Articles', 'Live Articles'])
    expect(rankPlaces('lay', places).map((p) => p.label)).toEqual(['Layout', 'Features Page Layout', 'Senate page'])
    expect(rankPlaces('edia', places).map((p) => p.label)).toEqual(['Media'])
  })
  it('needs every word, and searches the hint too', () => {
    expect(rankPlaces('feat lay', places).map((p) => p.label)).toEqual(['Features Page Layout'])
    expect(rankPlaces('homepage', places).map((p) => p.label)).toEqual(['Layout'])
    expect(rankPlaces('senate news', places).map((p) => p.label)).toEqual(['Senate page'])
  })
  it('treats regex characters as text', () => {
    expect(rankPlaces('(', places)).toEqual([])
  })
})

describe('slugFromQuery', () => {
  it('takes the slug from a pasted URL or a path', () => {
    expect(slugFromQuery('https://poly.rpi.edu/news/2026/11/senate-budget/')).toBe('senate-budget')
    expect(slugFromQuery('/news/2026/11/Senate-Budget?x=1#top')).toBe('senate-budget')
    expect(slugFromQuery('poly.rpi.edu/sports/2026/12/hockey-wins')).toBe('hockey-wins')
  })
  it('ignores plain words, bare numbers and junk', () => {
    expect(slugFromQuery('senate budget')).toBeNull()
    expect(slugFromQuery('/news/2026/11/')).toBeNull()
    expect(slugFromQuery('a/b c')).toBeNull()
    expect(slugFromQuery('https://')).toBeNull()
  })
})

describe('cleanQuery', () => {
  it('collapses spaces, trims and caps the length', () => {
    expect(cleanQuery('  senate   budget ')).toBe('senate budget')
    expect(cleanQuery(null)).toBe('')
    expect(cleanQuery('x'.repeat(500))).toHaveLength(120)
  })
})
