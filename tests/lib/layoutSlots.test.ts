import { describe, expect, it } from 'vitest'
import type { Article } from '../../components/FrontPage/types'
import { fillColumn } from '../../lib/layoutSlots'
import { getArticleUrl } from '../../utils/getArticleUrl'

const story = (id: number) => ({ id, slug: `s${id}`, section: 'news', title: `S${id}`, publishedDate: '2026-10-02T00:00:00Z' }) as Article
const pool = () => {
  let at = 100
  return () => story(at++)
}
const ids = (list: Article[]) => list.map((a) => a.id)

describe('fillColumn', () => {
  it('closes holes up, as layouts always have', () => {
    expect(ids(fillColumn('c', [story(1), null, story(2)], 4, pool()))).toEqual([1, 2, 100, 101])
  })
  it('fills holes where they are when places are kept', () => {
    expect(ids(fillColumn('c', [story(1), null, story(2)], 4, pool(), { keepPlaces: true }))).toEqual([1, 100, 2, 101])
  })
  it('marks places only while arranging', () => {
    expect(fillColumn('c', [story(1)], 1, pool())[0].slot).toBeUndefined()
    const [a, b, c] = fillColumn('c', [story(1)], 3, ((n) => () => (n++ ? null : story(9)))(0), { editing: true })
    expect([a.slot, b.slot, c.slot]).toEqual(['c-0~1~1', 'c-1~9~0', 'c-2~~0'])
    expect(getArticleUrl(a)).toBe('/news/2026/10/s1#slot:c-0~1~1')
    expect(getArticleUrl(c)).toBe('#slot:c-2~~0')
    expect(getArticleUrl(story(1))).toBe('/news/2026/10/s1')
  })
})
