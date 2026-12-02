import { describe, expect, it } from 'vitest'
import {
  HOME_TOP_LAYOUTS,
  HOME_TOP_LAYOUT_SPECS,
  HOME_TOP_PHONE_LAYOUT,
  homeTopStoryIds,
  isHomeTopLayout,
  planHomeTop,
  planHomeTopForWidths,
} from '@/lib/homeTop'

type S = { id: number; image: string | null; voice?: boolean }
const s = (id: number, photo = true): S => ({ id, image: photo ? `/p/${id}.jpg` : null })
/** A voice piece (a column, an editorial…) */
const v = (id: number, photo = true): S => ({ ...s(id, photo), voice: true })
const isVoice = (a: S) => Boolean(a.voice)

// Newest first; 1 and 4 have no photo
const pool = [s(1, false), s(2), s(3), s(4, false), s(5), s(6), s(7), s(8), s(9), s(10), s(11), s(12), s(13), s(14)]

describe('planHomeTop', () => {
  it('fills I’s photo slots in order (lead, left column, under the lead, right column) before its headlines', () => {
    const plan = planHomeTop('i', pool)
    expect([plan.lead?.id, plan['left-0']?.id, plan['left-1']?.id, plan['under-0']?.id, plan['under-1']?.id, plan['right-0']?.id, plan['right-1']?.id]).toEqual([2, 3, 5, 6, 7, 8, 9])
    expect(plan['left-2']?.id).toBe(1)
    expect(plan['right-2']?.id).toBe(4)
  })

  it('gives no layout more slots than Layout I, whose stories they all arrange', () => {
    const count = HOME_TOP_LAYOUT_SPECS[HOME_TOP_PHONE_LAYOUT].slots.length
    for (const layout of HOME_TOP_LAYOUTS) expect(HOME_TOP_LAYOUT_SPECS[layout].slots.length).toBeLessThanOrEqual(count)
  })

  it('shows only the phones’ stories (Layout I’s) in every layout, all of them when it has the slots', () => {
    const voiced = [...pool.slice(0, 12), v(15), v(16, false)]
    const pools = [pool, voiced, pool.slice(0, 5), [s(1, false), s(2, false), s(3)], pool.filter((a) => a.image)]
    for (const p of pools) {
      for (const pins of [{}, { lead: s(9) }]) {
        for (const layout of HOME_TOP_LAYOUTS) {
          const { plan, phonePlan } = planHomeTopForWidths(layout, p, pins, isVoice)
          expect(phonePlan).toEqual(planHomeTop(HOME_TOP_PHONE_LAYOUT, p, pins))
          const shown = homeTopStoryIds(plan)
          const phones = homeTopStoryIds(phonePlan)
          for (const id of shown) expect(phones.has(id)).toBe(true)
          expect(shown.size).toBe(Math.min(phones.size, HOME_TOP_LAYOUT_SPECS[layout].slots.length))
          expect(plan.lead).toEqual(phonePlan.lead)
        }
      }
    }
  })

  it('fills II’s voice slot with a voice piece from the top’s stories, then its photo slots, then its headlines', () => {
    // 7 is a voice piece with a photo: I shows it under the lead
    const p = pool.map((a) => (a.id === 7 ? v(7) : a))
    const { plan } = planHomeTopForWidths('ii', p, {}, isVoice)
    // The first voice slot takes it; the second, with no voice piece left, waits for the newest left
    expect(plan.quote?.id).toBe(7)
    expect(['lead', 'pair-0', 'pair-1', 'rail-0', 'first-photo', 'rail-2'].map((slot) => plan[slot]?.id)).toEqual([2, 3, 5, 6, 8, 9])
    expect(plan['rail-1']?.id).toBe(1)
    // Eight slots for I's nine: the last left (4) shows on phones only
    expect(homeTopStoryIds(plan).has('4')).toBe(false)
  })

  it('never reaches past the top’s stories for a voice piece', () => {
    // 15 is a voice piece, but too old for Layout I's nine
    const { plan } = planHomeTopForWidths('ii', [...pool, v(15)], {}, isVoice)
    expect(homeTopStoryIds(plan).has('15')).toBe(false)
    expect(plan['rail-1']).toBeDefined()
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

  it('uses each story once and falls back to a story without a photo when none with one is left', () => {
    const plain = [s(1, false), s(2, false), s(3)]
    const plan = planHomeTop('i', plain)
    expect(plan.lead?.id).toBe(3)
    expect(plan['left-0']?.id).toBe(1)
    expect(plan['left-1']?.id).toBe(2)
    expect(plan['under-0']).toBeUndefined()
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
    expect(isHomeTopLayout('i')).toBe(true)
    expect(isHomeTopLayout('ii')).toBe(true)
    expect(isHomeTopLayout('iii')).toBe(false)
    expect(isHomeTopLayout('aries')).toBe(false)
    expect(isHomeTopLayout('V')).toBe(false)
  })
})
