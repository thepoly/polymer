import { describe, expect, it } from 'vitest'
import { SHORTCUTS, pickShortcuts } from '@/lib/newsroomShortcuts'

const R = '/newsroom'
const all = () => true

describe('pickShortcuts', () => {
  it('gives everything, in order, to someone who can open it all', () => {
    const picked = pickShortcuts(R, all, all)
    expect(picked.map((s) => s.label)).toEqual([
      'New article',
      'Edit article',
      'Media',
      'Homepage layout',
      'News layout',
      'Features layout',
      'Sports layout',
      'Opinion layout',
    ])
    expect(picked.map((s) => s.href)).toEqual([
      '/newsroom/collections/articles/create',
      '/newsroom/collections/articles',
      '/newsroom/collections/media',
      '/newsroom/collections/layout',
      '/newsroom/collections/news-page-layout',
      '/newsroom/collections/features-page-layout',
      '/newsroom/collections/sports-page-layout',
      '/newsroom/collections/opinion-page-layout',
    ])
    expect(new Set(picked.map((s) => s.key)).size).toBe(SHORTCUTS.length)
  })

  it('drops places the person cannot open', () => {
    const open = new Set(['articles', 'media', 'sports-page-layout'])
    const picked = pickShortcuts(R, (slug) => open.has(slug), all)
    expect(picked.map((s) => s.label)).toEqual(['New article', 'Edit article', 'Media', 'Sports layout'])
  })

  it('drops "New article" without create permission', () => {
    const picked = pickShortcuts(R, all, () => false)
    expect(picked[0].label).toBe('Edit article')
  })
})
