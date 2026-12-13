import { describe, expect, it } from 'vitest'
import { layoutAccess } from '../../lib/layoutAccess'

const may = (user: unknown) => layoutAccess({ req: { user } } as never)

describe('who may change the layouts', () => {
  it('lets senior editors and administrators', () => {
    for (const role of ['eic', 'admin']) expect(may({ roles: [role] })).toBe(true)
  })
  it('lets nobody else, a section’s editor included', () => {
    for (const who of [null, undefined, { roles: ['writer'] }, { roles: ['editor'], section: 'sports' }]) expect(may(who)).toBe(false)
  })
})
