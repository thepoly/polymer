import { describe, expect, it } from 'vitest'
import {
  EMPTY_HOME_NEWS_PINS,
  homeNewsPinsOf,
  planHomeNews,
  readHomeNewsPins,
  type HomeNewsPins,
  type HomeNewsStory,
} from '@/lib/homeNews'

const day = (n: number) => new Date(Date.UTC(2026, 10, n)).toISOString()
const story = (id: number, date: number, hasPhoto = true, section = 'news'): HomeNewsStory => ({
  id,
  section,
  publishedAt: day(date),
  hasPhoto,
})
const pins = (lead: number | null, ...cards: (number | null)[]): HomeNewsPins => ({
  lead,
  cards: [0, 1, 2].map((i) => cards[i] ?? null),
})

// Newest first: Nov 28 down to Nov 1
const pool = [
  story(1, 28),
  story(2, 27, false),
  story(3, 26),
  story(4, 25),
  story(5, 24),
  story(6, 10),
  story(7, 1),
]
const anchor = Date.parse(day(28))
const none = new Set<number>()

describe('homeNewsPinsOf / readHomeNewsPins', () => {
  it('reads [lead, card 1, card 2, card 3], 0 as empty', () => {
    expect(homeNewsPinsOf([5, 0, 7])).toEqual(pins(5, null, 7))
  })
  it('treats anything missing or invalid as unpinned', () => {
    expect(readHomeNewsPins(null)).toEqual(EMPTY_HOME_NEWS_PINS)
    expect(readHomeNewsPins({ news: { pinnedArticles: ['x', -1, 2.5] } })).toEqual(EMPTY_HOME_NEWS_PINS)
  })
})

describe('planHomeNews', () => {
  it('fills by recency, photo stories first', () => {
    const plan = planHomeNews(pool, EMPTY_HOME_NEWS_PINS, { anchor, above: none, exclude: none })
    expect(plan.lead).toBe(1)
    // Story 2 has no photo, so the photo stories come first
    expect(plan.cards).toEqual([3, 4, 5])
  })

  it('skips stories shown higher up and in the Student Government boxes', () => {
    const plan = planHomeNews(pool, EMPTY_HOME_NEWS_PINS, { anchor, above: new Set([1]), exclude: new Set([3]) })
    expect(plan.lead).toBe(4)
    expect(plan.cards).toEqual([5, 6, 7])
  })

  it('keeps a fresh pin in its slot', () => {
    const plan = planHomeNews(pool, pins(5, null, 4), { anchor, above: none, exclude: none })
    expect(plan.lead).toBe(5)
    expect(plan.cards).toEqual([1, 4, 3])
    expect(plan.pinStatus).toEqual({ lead: 'shown', cards: [null, 'shown', null] })
  })

  it('drops a pin more than 14 days older than the newest story', () => {
    // Story 6 is 18 days older than the newest
    const plan = planHomeNews(pool, pins(6), { anchor, above: none, exclude: none })
    expect(plan.lead).toBe(1)
    expect(plan.pinStatus.lead).toBe('stale')
  })

  it('measures staleness from the newest story, not today', () => {
    // Over a break nothing new comes out: the pin holds
    const quiet = [story(6, 10), story(7, 1)]
    const plan = planHomeNews(quiet, pins(7), { anchor: Date.parse(day(10)), above: none, exclude: none })
    expect(plan.lead).toBe(7)
  })

  it('refuses pins that are not News, unpublished, shown above or pinned twice', () => {
    const mixed = [...pool, story(9, 27, true, 'opinion')]
    const plan = planHomeNews(mixed, pins(9, 99, 1, 3), { anchor, above: new Set([1]), exclude: none })
    expect(plan.pinStatus).toEqual({ lead: 'unavailable', cards: ['unavailable', 'duplicate', 'shown'] })
    const doubled = planHomeNews(pool, pins(3, 3), { anchor, above: none, exclude: none })
    expect(doubled.pinStatus.cards[0]).toBe('duplicate')
    expect(doubled.cards).not.toContain(3)
  })

  it('leaves out slots it cannot fill', () => {
    const plan = planHomeNews([story(1, 28)], EMPTY_HOME_NEWS_PINS, { anchor, above: none, exclude: none })
    expect(plan.lead).toBe(1)
    expect(plan.cards).toEqual([])
  })
})
