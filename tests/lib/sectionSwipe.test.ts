import { describe, expect, it } from 'vitest'
import { sectionIndexOf, swipeDirection } from '@/components/sectionSwipe'

describe('section swipe direction', () => {
  it('places the front page, then the sections in header order', () => {
    expect(['/', '/news', '/features', '/opinion', '/sports'].map(sectionIndexOf)).toEqual([0, 1, 2, 3, 4])
  })

  it('counts a page inside a section as that section, and anything else as none', () => {
    expect(sectionIndexOf('/sports/2026/10/engineers-split-hockey-weekend')).toBe(4)
    expect(sectionIndexOf('/news/student-government')).toBe(1)
    expect(sectionIndexOf('/newsletter')).toBe(-1)
    expect(sectionIndexOf('/about')).toBe(-1)
  })

  it('brings a section to the right in from the right, and one to the left in from the left', () => {
    expect(swipeDirection('/news', '/sports')).toBe(1)
    expect(swipeDirection('/sports', '/news')).toBe(-1)
    expect(swipeDirection('/opinion', '/')).toBe(-1)
    expect(swipeDirection('/opinion/2026/11/some-column', '/features')).toBe(-1)
  })

  it('does not slide within a section, from other pages, or to pages that are not section fronts', () => {
    expect(swipeDirection('/news', '/news')).toBe(0)
    expect(swipeDirection('/news/2026/11/story', '/news')).toBe(0)
    expect(swipeDirection('/about', '/news')).toBe(0)
    expect(swipeDirection('/news', '/about')).toBe(0)
  })
})
