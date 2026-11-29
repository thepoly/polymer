import { describe, expect, it } from 'vitest'
import { planHomeSports, type SportsPins } from '@/lib/homeSports'

type S = { id: number; image: string | null }
const s = (id: number, photo = true): S => ({ id, image: photo ? `/p/${id}.jpg` : null })

// Newest first
const articles = [s(1), s(2, false), s(3), s(4), s(5), s(6)]
const none = new Set<string>()
const pins = (over: Partial<SportsPins<S>> = {}): SportsPins<S> => ({
  lead: null,
  belowLead: null,
  belowLead2: null,
  headlines: [null, null, null],
  featured: [],
  ...over,
})
const ids = (list: S[]) => list.map((a) => a.id)

describe('planHomeSports', () => {
  it('fills like /sports: newest photo story leads, the next three are the headlines', () => {
    const plan = planHomeSports(articles, pins(), none)
    expect(plan.lead?.id).toBe(1)
    // Story 2 has no photo, so photo stories come first
    expect(ids(plan.headlines)).toEqual([3, 4, 5])
  })

  it('keeps the Sports Layout pins in their slots', () => {
    const plan = planHomeSports(articles, pins({ lead: s(5), headlines: [null, s(6), null] }), none)
    expect(plan.lead?.id).toBe(5)
    expect(ids(plan.headlines)).toEqual([1, 6, 3])
  })

  it('never auto-fills a story pinned elsewhere on /sports', () => {
    const plan = planHomeSports(articles, pins({ belowLead: s(1), featured: [s(3)] }), none)
    expect(plan.lead?.id).toBe(4)
    expect(ids(plan.headlines)).toEqual([5, 6, 2])
  })

  it('skips stories the homepage top shows, pinned or not', () => {
    const plan = planHomeSports(articles, pins({ lead: s(5) }), new Set(['5', '1']))
    expect(plan.lead?.id).toBe(3)
    expect(ids(plan.headlines)).toEqual([4, 6, 2])
  })

  it('leaves out headlines it cannot fill', () => {
    const plan = planHomeSports([s(1), s(2)], pins(), none)
    expect(plan.lead?.id).toBe(1)
    expect(ids(plan.headlines)).toEqual([2])
  })
})
