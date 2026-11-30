import { describe, expect, it } from 'vitest'
import { MOST_READ_MAX_AGE_DAYS, MOST_READ_VIEW_DAYS, mostReadWindow, pickMostRead } from '@/lib/mostRead'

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
