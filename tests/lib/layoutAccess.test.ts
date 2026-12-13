import { describe, expect, it } from 'vitest'
import { arrangesHomepage, arrangesPage } from '../../lib/layoutAccess'

const sports = { roles: ['editor'], section: 'sports' }

describe('who may arrange a page', () => {
  it('lets senior editors and administrators arrange any', () => {
    for (const role of ['eic', 'admin']) {
      expect(arrangesPage({ roles: [role] }, 'opinion')).toBe(true)
      expect(arrangesHomepage({ roles: [role] })).toBe(true)
    }
  })
  it('keeps a section’s editor to their own', () => {
    expect(arrangesPage(sports, 'sports')).toBe(true)
    expect(arrangesPage(sports, 'features')).toBe(false)
    expect(arrangesHomepage(sports)).toBe(true)
  })
  it('lets nobody else', () => {
    for (const who of [null, undefined, { roles: ['writer'], section: 'sports' }, { roles: ['editor'], section: null }]) {
      expect(arrangesPage(who, 'sports')).toBe(false)
      expect(arrangesHomepage(who)).toBe(false)
    }
  })
})
