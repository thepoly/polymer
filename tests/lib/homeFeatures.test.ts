import { describe, expect, it } from 'vitest'
import { planHomeFeatures } from '@/lib/homeFeatures'
import type { FrontStory } from '@/lib/featuresFront'

const day = (n: number) => new Date(Date.UTC(2026, 10, 1) + n * 86_400_000).toISOString()
/** `daysAgo` before Nov 1, 2026 (the newest story here) */
const story = (id: number, daysAgo: number, hasPhoto = true): FrontStory => ({ id, publishedAt: day(-daysAgo), hasPhoto, dept: null })

// Newest first
const stories = [
  story(1, 0),
  story(2, 3, false),
  story(3, 10),
  story(4, 20),
  story(5, 30, false),
  story(6, 40),
  story(7, 50),
  story(8, 60),
]
const none = new Set<string>()

describe('planHomeFeatures', () => {
  it('fills like the top of /features: cover, two photo stories, then the next four', () => {
    const plan = planHomeFeatures(stories, null, none)
    expect(plan.cover).toBe(1)
    expect(plan.left).toEqual([3, 4])
    // Story 2 has no photo, so it goes to the list
    expect(plan.right).toEqual([2, 5, 6, 7])
  })

  it('keeps a fresh cover pin with a photo', () => {
    const plan = planHomeFeatures(stories, 6, none)
    expect(plan.cover).toBe(6)
    expect(plan.left).toEqual([1, 3])
  })

  it('drops a cover pin more than 42 days older than the newest story, or one without a photo', () => {
    expect(planHomeFeatures(stories, 8, none).cover).toBe(1)
    expect(planHomeFeatures(stories, 5, none).cover).toBe(1)
  })

  it('skips stories the homepage top shows, the pinned cover too', () => {
    const plan = planHomeFeatures(stories, 6, new Set(['6', '1']))
    expect(plan.cover).toBe(3)
    expect(plan.left).toEqual([4, 7])
    expect(plan.right).toEqual([2, 5, 8])
  })

  it('leaves out stories older than a year before the newest', () => {
    const plan = planHomeFeatures([story(1, 0), story(2, 400)], null, none)
    expect(plan).toEqual({ cover: 1, left: [], right: [] })
  })

  it('has no block without a story with a photo', () => {
    expect(planHomeFeatures([story(1, 0, false)], null, none)).toEqual({ cover: null, left: [], right: [] })
  })
})
