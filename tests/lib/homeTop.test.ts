import { describe, expect, it } from 'vitest'
import { HOME_TOP_LAYOUTS, HOME_TOP_LAYOUT_SPECS, homeTopStoryIds, isHomeTopLayout, planHomeTop } from '@/lib/homeTop'

type S = { id: number; image: string | null }
const s = (id: number, photo = true): S => ({ id, image: photo ? `/p/${id}.jpg` : null })

// Newest first; 1 and 4 have no photo
const pool = [s(1, false), s(2), s(3), s(4, false), s(5), s(6), s(7), s(8), s(9), s(10), s(11), s(12), s(13), s(14)]

describe('planHomeTop', () => {
  it('gives the lead the newest story with a photo, and the newest without one goes to a text slot', () => {
    const plan = planHomeTop('ii', pool)
    expect(plan.lead?.id).toBe(2)
    expect([plan['pair-0']?.id, plan['pair-1']?.id]).toEqual([3, 5])
    expect([plan['rail-0']?.id, plan['rail-1']?.id, plan['rail-2']?.id]).toEqual([1, 4, 6])
  })

  it('fills I’s photo slots in order (lead, left column, under the lead, right column) before its headline', () => {
    const plan = planHomeTop('i', pool)
    expect([plan.lead?.id, plan['left-0']?.id, plan['left-1']?.id, plan['under-0']?.id, plan['under-1']?.id, plan['right-0']?.id, plan['right-1']?.id]).toEqual([2, 3, 5, 6, 7, 8, 9])
    expect(plan['left-2']?.id).toBe(1)
    expect(plan['right-2']).toBeUndefined()
  })

  it('shows Most Read in every layout', () => {
    expect(HOME_TOP_LAYOUTS.filter((l) => HOME_TOP_LAYOUT_SPECS[l].mostRead)).toEqual(['i', 'ii', 'iii', 'iv'])
  })

  it('puts a pinned lead first and fills the rest around it without repeating it', () => {
    const plan = planHomeTop('i', pool, { lead: s(9) })
    expect(plan.lead?.id).toBe(9)
    expect([plan['left-0']?.id, plan['left-1']?.id, plan['under-0']?.id, plan['under-1']?.id, plan['right-0']?.id, plan['right-1']?.id]).toEqual([2, 3, 5, 6, 7, 8])
    expect(Object.values(plan).filter((a) => a?.id === 9)).toHaveLength(1)
  })

  it('keeps a pinned lead even when it is also the newest story', () => {
    const plan = planHomeTop('i', pool, { lead: s(2) })
    expect([plan.lead?.id, plan['left-0']?.id]).toEqual([2, 3])
  })

  it('fills both of III’s leads with photo stories before the text slots', () => {
    const plan = planHomeTop('iii', pool)
    expect([plan.lead?.id, plan['lead-2']?.id]).toEqual([2, 3])
    expect(plan['row-0']?.id).toBe(1)
  })

  it('uses each story once and falls back to a story without a photo when none with one is left', () => {
    const plain = [s(1, false), s(2, false), s(3)]
    const plan = planHomeTop('iv', plain)
    expect(plan.lead?.id).toBe(3)
    expect(plan['row-0']?.id).toBe(1)
    expect(plan['row-1']?.id).toBe(2)
    expect(plan['row-2']).toBeUndefined()
    expect(homeTopStoryIds(plan)).toEqual(new Set(['3', '1', '2']))
  })

  it('fills every slot of every layout when there are enough stories', () => {
    for (const layout of HOME_TOP_LAYOUTS) {
      const plan = planHomeTop(layout, pool)
      const slots = HOME_TOP_LAYOUT_SPECS[layout].slots
      expect(slots.every((slot) => plan[slot.id])).toBe(true)
      expect(homeTopStoryIds(plan).size).toBe(slots.length)
    }
  })

  it('knows its layout names', () => {
    expect(isHomeTopLayout('ii')).toBe(true)
    expect(isHomeTopLayout('aries')).toBe(false)
    expect(isHomeTopLayout('V')).toBe(false)
  })
})
