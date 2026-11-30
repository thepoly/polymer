import { describe, expect, it } from 'vitest'
import { planHomeOpinion } from '@/lib/homeOpinion'

type S = { id: number; image: string | null }
const s = (id: number, photo = true): S => ({ id, image: photo ? `/p/${id}.jpg` : null })

// Newest first; stories 1 and 3 have no photo
const articles = [s(1, false), s(2), s(3, false), s(4), s(5)]
const byId = new Map(articles.map((a) => [a.id, a]))
const none = new Set<string>()
const ids = (list: S[]) => list.map((a) => a.id)

describe('planHomeOpinion', () => {
  it('leads with the newest story with a photo; the next two newest go beside it', () => {
    const plan = planHomeOpinion(articles, [], none)
    expect(plan.lead?.id).toBe(2)
    expect(plan.leadPhoto).toBe(true)
    expect(ids(plan.stories)).toEqual([1, 3])
  })

  it('leads with the newest, without a photo, when no story has one', () => {
    const plain = [s(1, false), s(2, false), s(3, false)]
    const plan = planHomeOpinion(plain, [], none)
    expect(plan.lead?.id).toBe(1)
    expect(plan.leadPhoto).toBe(false)
    expect(ids(plan.stories)).toEqual([2, 3])
  })

  it("shows Opinion's Choice in order and keeps its picks out of the lead and stories", () => {
    const plan = planHomeOpinion(articles, [byId.get(2)!, null, byId.get(1)!], none)
    expect(ids(plan.choice)).toEqual([2, 1])
    expect(plan.lead?.id).toBe(4)
    expect(ids(plan.stories)).toEqual([3, 5])
  })

  it("skips stories the homepage top shows, but keeps Opinion's Choice picks it shows", () => {
    const plan = planHomeOpinion(articles, [byId.get(4)!], new Set(['2', '4', '3']))
    expect(plan.lead?.id).toBe(5)
    expect(ids(plan.stories)).toEqual([1])
    expect(ids(plan.choice)).toEqual([4])
  })

  it('shows nothing when there are no stories', () => {
    const plan = planHomeOpinion([] as S[], [], none)
    expect(plan.lead).toBeNull()
    expect(plan.stories).toEqual([])
  })
})
