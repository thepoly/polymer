import { describe, expect, it } from 'vitest'
import EventSubmissions from '../../collections/EventSubmissions'
import Submissions from '../../collections/Submissions'

const as = (user: unknown) => ({ req: { user } }) as never

describe.each([Submissions, EventSubmissions])('what readers send in: $slug', (collection) => {
  const { read, update } = collection.access!
  it('is for senior editors and administrators', () => {
    for (const role of ['eic', 'admin']) expect([read!(as({ roles: [role] })), update!(as({ roles: [role] }))]).toEqual([true, true])
  })
  it('is closed to everybody else', () => {
    for (const user of [null, { roles: ['writer'] }, { roles: ['editor'], section: 'opinion' }, { roles: ['eic'], retired: true }]) expect([read!(as(user)), update!(as(user))]).toEqual([false, false])
  })
})
