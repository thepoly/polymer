import { describe, expect, it, vi } from 'vitest'

vi.mock('payload', () => ({}))
const { newestMatching } = await import('@/lib/studentGovTimeline')

type Doc = { id: number; publishedDate: string; createdAt: string; ok: boolean }
// Newest first; noon UTC is the same day in Troy
const doc = (id: number, day: string, ok = true): Doc => ({ id, publishedDate: `${day}T16:00:00.000Z`, createdAt: `${day}T16:00:00.000Z`, ok })
const pager = (all: Doc[]) => {
  const reads: number[] = []
  const fetchPage = async (page: number, size: number) => {
    reads.push(page)
    const docs = all.slice((page - 1) * size, page * size)
    return { docs, hasNextPage: page * size < all.length }
  }
  return { fetchPage, reads }
}

describe('newestMatching', () => {
  it('reads everything when there is no limit', async () => {
    const all = Array.from({ length: 1200 }, (_, i) => doc(i, `2026-0${1 + (i % 9)}-10`))
    const { fetchPage, reads } = pager(all)
    expect(await newestMatching(fetchPage, () => true, Infinity)).toHaveLength(1200)
    expect(reads).toEqual([1, 2, 3])
  })

  it('stops once enough are found and their last day is finished, across a page break', async () => {
    // Three wanted, so pages of ten: the third match falls on Nov 20 at the
    // end of page 5, and Nov 20 continues onto page 6 (a duplicate copy could
    // be there)
    const all = [
      ...Array.from({ length: 47 }, (_, i) => doc(i, '2026-11-25', false)),
      doc(100, '2026-11-24'), doc(101, '2026-11-22'), doc(102, '2026-11-20'),
      doc(103, '2026-11-20'), doc(104, '2026-11-20', false), doc(105, '2026-11-19'),
      ...Array.from({ length: 100 }, (_, i) => doc(200 + i, '2026-10-01')),
    ]
    const { fetchPage, reads } = pager(all)
    const got = await newestMatching(fetchPage, (d) => d.ok, 3)
    expect(got.map((d) => d.id)).toEqual([100, 101, 102, 103])
    expect(reads).toEqual([1, 2, 3, 4, 5, 6])
  })

  it('skips what it does not accept', async () => {
    const all = [doc(1, '2026-11-25', false), doc(2, '2026-11-24'), doc(3, '2026-11-23', false), doc(4, '2026-11-22')]
    const { fetchPage } = pager(all)
    expect((await newestMatching(fetchPage, (d) => d.ok, 2)).map((d) => d.id)).toEqual([2, 4])
  })
})
