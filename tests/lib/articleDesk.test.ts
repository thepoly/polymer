import { describe, expect, it } from 'vitest'
import { articleQueryString, parseArticleQuery, shortName } from '@/lib/articleDesk'

describe('parseArticleQuery', () => {
  it('defaults to every article, last saved first, page 1', () => {
    expect(parseArticleQuery({})).toEqual({ status: 'all', section: 'all', mine: false, q: '', sort: 'edited', page: 1 })
  })

  it('reads filters and ignores junk', () => {
    expect(parseArticleQuery({ status: 'changed', section: 'sports', mine: '1', q: ' hockey ', by: 'published', page: '3' })).toEqual({
      status: 'changed',
      section: 'sports',
      mine: true,
      q: 'hockey',
      sort: 'published',
      page: 3,
    })
    expect(parseArticleQuery(new URLSearchParams('status=nope&section=arts&mine=yes&by=x&page=-2'))).toEqual({
      status: 'all',
      section: 'all',
      mine: false,
      q: '',
      sort: 'edited',
      page: 1,
    })
  })

  it('leaves Payload’s own sort param alone', () => {
    expect(parseArticleQuery({ sort: 'published' }).sort).toBe('edited')
  })
})

describe('articleQueryString', () => {
  const base = parseArticleQuery({})

  it('is empty for the default view', () => {
    expect(articleQueryString(base)).toBe('')
  })

  it('writes only what differs from the default', () => {
    expect(articleQueryString(base, { status: 'draft', section: 'news', mine: true, q: 'senate', sort: 'published' })).toBe(
      '?status=draft&section=news&mine=1&q=senate&by=published',
    )
  })

  it('goes back to page 1 when a filter changes, and keeps the page otherwise', () => {
    const onPage3 = { ...base, page: 3 }
    expect(articleQueryString(onPage3, { section: 'opinion' })).toBe('?section=opinion')
    expect(articleQueryString(onPage3, { page: 4 })).toBe('?page=4')
  })
})

describe('shortName', () => {
  it('shortens the last name to its initial', () => {
    expect(shortName('Anthony', 'Santiago')).toBe('Anthony S.')
    expect(shortName('Anthony', '')).toBe('Anthony')
    expect(shortName(null, 'Santiago')).toBe('Santiago')
  })
})
