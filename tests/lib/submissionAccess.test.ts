import { describe, expect, it } from 'vitest'
import EventSubmissions from '../../collections/EventSubmissions'
import Submissions from '../../collections/Submissions'

const as = (user: unknown) => ({ req: { user } }) as never
const writer = { id: 1, roles: ['writer'] }

describe.each([Submissions, EventSubmissions])('what readers send in: $slug', (collection) => {
  const { read, update } = collection.access!
  it('is open to every active account', () => {
    for (const user of [writer, { id: 2, roles: [] }, { id: 3, roles: ['admin'] }]) expect([read!(as(user)), update!(as(user))]).toEqual([true, true])
  })
  it('is closed to anyone signed out or retired', () => {
    for (const user of [null, { ...writer, retired: true }]) expect([read!(as(user)), update!(as(user))]).toEqual([false, false])
  })
  it('lets only editors change more than the status', () => {
    for (const field of collection.fields as { name: string; access?: { update?: (a: never) => boolean } }[]) {
      expect(field.access?.update?.(as(writer)) ?? true).toBe(field.name === 'status')
      expect(field.access?.update?.(as({ id: 4, roles: ['editor'] })) ?? true).toBe(true)
    }
  })
})
