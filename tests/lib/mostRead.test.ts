import { beforeEach, describe, expect, it, vi } from 'vitest'
import { MOST_READ_MAX_AGE_DAYS, MOST_READ_VIEW_DAYS, mostReadRanking, mostReadWindow, pickMostRead, resetMostReadRanking } from '@/lib/mostRead'

const DAY = 24 * 60 * 60 * 1000

describe('mostReadWindow', () => {
  it('counts the last 60 days, of stories from the last 60, up to the current hour', () => {
    expect([MOST_READ_VIEW_DAYS, MOST_READ_MAX_AGE_DAYS]).toEqual([60, 60])
    const w = mostReadWindow(new Date('2026-11-29T22:47:13Z'))
    expect(w.frozen).toBe(false)
    expect(w.end.toISOString()).toBe('2026-11-29T22:00:00.000Z')
    expect(w.end.getTime() - w.viewsFrom.getTime()).toBe(MOST_READ_VIEW_DAYS * DAY)
    expect(w.end.getTime() - w.publishedFrom.getTime()).toBe(MOST_READ_MAX_AGE_DAYS * DAY)
  })

  it('stays live through the end of April (New York time)', () => {
    // 11:30pm on April 30 in New York
    const w = mostReadWindow(new Date('2027-05-01T03:30:00Z'))
    expect(w.frozen).toBe(false)
  })

  it('freezes at May 1, 00:00 New York time from May through August', () => {
    for (const at of ['2027-05-01T04:00:00Z', '2027-06-15T12:00:00Z', '2027-08-31T23:00:00Z']) {
      const w = mostReadWindow(new Date(at))
      expect(w.frozen).toBe(true)
      expect(w.end.toISOString()).toBe('2027-05-01T04:00:00.000Z')
    }
  })

  it('comes back live on September 1 (New York time)', () => {
    expect(mostReadWindow(new Date('2027-09-01T03:59:00Z')).frozen).toBe(true) // 11:59pm Aug 31
    expect(mostReadWindow(new Date('2027-09-01T04:00:00Z')).frozen).toBe(false)
  })
})

describe('pickMostRead', () => {
  const stories = new Map(['1', '2', '3', '4', '5', '6', '7'].map((id) => [id, { id }]))

  it('keeps rank order, skips ones not found, and stops at the count', () => {
    const ranked = ['3', '99', '1', '5', '2', '7', '6', '4']
    const picked = pickMostRead(ranked, stories, 4)
    expect(picked.map((s) => s.id)).toEqual(['3', '1', '5', '2'])
  })

  it('returns fewer when not enough are found', () => {
    expect(pickMostRead(['1', '98', '99'], stories, 5).map((s) => s.id)).toEqual(['1'])
  })
})

describe('mostReadRanking', () => {
  const hour = (h: number) => mostReadWindow(new Date(Date.UTC(2026, 10, 10, h, 30)))
  const later = <T,>(value: T, ms: number) => new Promise<T>((resolve) => setTimeout(() => resolve(value), ms))
  const failing = (ms: number) => () => new Promise<string[]>((_, reject) => setTimeout(() => reject(new Error('timeout')), ms))

  beforeEach(() => resetMostReadRanking())

  it('waits for the first ranking, up to the cold wait', async () => {
    expect(await mostReadRanking(hour(14), { query: () => later(['1', '2'], 10), coldWaitMs: 200 })).toEqual(['1', '2'])
  })

  it('gives up on a slow first ranking after the cold wait, and has it for the next page', async () => {
    const query = vi.fn(() => later(['7'], 80))
    expect(await mostReadRanking(hour(14), { query, coldWaitMs: 20 })).toBeNull()
    await later(null, 100)
    expect(await mostReadRanking(hour(14), { query, coldWaitMs: 20 })).toEqual(['7'])
    expect(query).toHaveBeenCalledTimes(1)
  })

  it('shows the previous hour at once while the new hour loads', async () => {
    await mostReadRanking(hour(14), { query: () => later(['old'], 1), coldWaitMs: 200 })
    const query = vi.fn(() => later(['new'], 50))
    expect(await mostReadRanking(hour(15), { query, coldWaitMs: 200 })).toEqual(['old'])
    await later(null, 80)
    expect(await mostReadRanking(hour(15), { query, coldWaitMs: 200 })).toEqual(['new'])
    expect(query).toHaveBeenCalledTimes(1)
  })

  it('keeps the last good ranking when a refresh fails, and waits before asking again', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    await mostReadRanking(hour(14), { query: () => later(['good'], 1), coldWaitMs: 200 })
    const query = vi.fn(failing(5))
    expect(await mostReadRanking(hour(15), { query, coldWaitMs: 200 })).toEqual(['good'])
    await later(null, 20)
    expect(await mostReadRanking(hour(15), { query, coldWaitMs: 200 })).toEqual(['good'])
    expect(query).toHaveBeenCalledTimes(1)
  })
})
