import { describe, expect, it } from 'vitest'
import { busiestDay, fillDays, newYorkDay, newYorkMidnight, semesterOf, splitStories, type TopStory } from '@/lib/readerStats'

describe('semesterOf', () => {
  it('starts fall on Aug 15 and spring on Jan 1, New York time', () => {
    const fall = semesterOf(new Date('2026-12-03T18:00:00Z'))
    expect(fall.day).toBe('2026-08-15')
    expect(fall.start.toISOString()).toBe('2026-08-15T04:00:00.000Z')
    const spring = semesterOf(new Date('2027-03-01T15:00:00Z'))
    expect(spring.day).toBe('2027-01-01')
    expect(spring.start.toISOString()).toBe('2027-01-01T05:00:00.000Z')
  })
  it('switches at New York midnight', () => {
    expect(semesterOf(new Date('2027-08-15T03:00:00Z')).day).toBe('2027-01-01') // 11 pm Aug 14
    expect(semesterOf(new Date('2027-08-15T04:00:00Z')).day).toBe('2027-08-15')
    expect(semesterOf(new Date('2027-01-01T04:00:00Z')).day).toBe('2026-08-15') // 11 pm Dec 31
    expect(semesterOf(new Date('2027-01-01T05:00:00Z')).day).toBe('2027-01-01')
  })
  it('finds the start of a New York day in summer and winter time', () => {
    expect(newYorkMidnight('2026-08-15').toISOString()).toBe('2026-08-15T04:00:00.000Z')
    expect(newYorkMidnight('2026-01-01').toISOString()).toBe('2026-01-01T05:00:00.000Z')
  })
})

describe('busiestDay', () => {
  it('picks the semester day with the most readers, the earlier on a tie', () => {
    const rows: [string, number][] = [['2026-08-10', 900], ['2026-08-15', 40], ['2026-09-02', 300], ['2026-10-01', 300], ['2026-11-01', 12]]
    expect(busiestDay(rows, '2026-08-15')).toEqual({ day: '2026-09-02', readers: 300 })
    expect(busiestDay([], '2026-08-15')).toBeNull()
  })
})

describe('fillDays', () => {
  it('lists every New York day up to the end, zero where PostHog has none', () => {
    const end = new Date('2026-12-03T15:00:00Z')
    const days = fillDays([['2026-12-01', 801], ['2026-12-03', 64]], end, 4)
    expect(days).toEqual([
      { day: '2026-11-30', readers: 0 },
      { day: '2026-12-01', readers: 801 },
      { day: '2026-12-02', readers: 0 },
      { day: '2026-12-03', readers: 64 },
    ])
  })
  it('uses the New York date late in the evening and across a clock change', () => {
    expect(newYorkDay(new Date('2026-12-04T03:00:00Z'))).toBe('2026-12-03')
    const days = fillDays([], new Date('2026-11-02T12:00:00Z'), 3)
    expect(days.map((d) => d.day)).toEqual(['2026-10-31', '2026-11-01', '2026-11-02'])
  })
})

describe('splitStories', () => {
  const s = (title: string, publishedDate: string | null): TopStory => ({ title, path: null, section: null, publishedDate, readers: 1 })
  it('puts stories from the last 30 days in new, older or undated ones in the archive, five each', () => {
    const end = new Date('2026-12-03T15:00:00Z')
    const { newStories, archiveStories } = splitStories(
      [s('a', '2026-11-18T00:02:35-05:00'), s('b', '2024-11-24T14:57:26-05:00'), s('c', null), s('d', '2026-11-03T14:00:00Z'), s('e', '2026-11-03T15:00:00Z')],
      end,
    )
    expect(newStories.map((x) => x.title)).toEqual(['a', 'e'])
    expect(archiveStories.map((x) => x.title)).toEqual(['b', 'c', 'd'])
    const many = Array.from({ length: 8 }, (_, i) => s(String(i), '2026-12-01'))
    expect(splitStories(many, end).newStories).toHaveLength(5)
  })
})
