import { describe, expect, it } from 'vitest'
import { refusesAccountChange as refuses } from '../../lib/adminGuard'

const admin = { id: 1, roles: ['admin'], email: 'a@x' }
const senior = { id: 2, roles: ['eic'], email: 's@x' }
const writer = { id: 3, roles: ['writer'], email: 'w@x' }

describe('refusesAccountChange', () => {
  it('lets administrators and scripts do anything', () => {
    expect(refuses(admin, senior, { roles: ['admin'] })).toBeNull()
    expect(refuses(admin, admin, 'delete')).toBeNull()
    expect(refuses(null, null, { roles: ['admin'] })).toBeNull()
  })
  it('keeps senior editors from making an administrator, themselves included', () => {
    expect(refuses(senior, senior, { roles: ['eic', 'admin'] })).toMatch(/make/)
    expect(refuses(senior, null, { roles: ['admin'], email: 'n@x', password: 'p' })).toMatch(/make/)
    expect(refuses(senior, admin, { roles: ['writer'] })).toMatch(/stop/)
  })
  it('keeps an administrator’s account out of their hands', () => {
    expect(refuses(senior, admin, { password: 'p' })).toMatch(/password/)
    expect(refuses(senior, admin, { email: 'other@x' })).toMatch(/email/)
    expect(refuses(senior, admin, { retired: true })).toMatch(/retire/)
    expect(refuses(senior, admin, 'delete')).toMatch(/delete/)
  })
  it('leaves everything else as it was', () => {
    expect(refuses(senior, writer, { roles: ['eic'], retired: true, email: 'n@x', password: 'p' })).toBeNull()
    expect(refuses(senior, writer, 'delete')).toBeNull()
    expect(refuses(senior, admin, { roles: ['admin'], email: 'a@x', retired: false })).toBeNull()
    expect(refuses(writer, writer, { password: 'p', email: 'n@x' })).toBeNull()
  })
})
