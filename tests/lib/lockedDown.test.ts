import { describe, expect, it, vi } from 'vitest'
import DeviceTokens from '../../collections/DeviceTokens'
import EventSubmissions from '../../collections/EventSubmissions'
import FeaturesPageLayout from '../../collections/FeaturesPageLayout'
import Layout from '../../collections/Layout'
import Media from '../../collections/Media'
import OpinionPageLayout from '../../collections/OpinionPageLayout'
import StaffPageLayout from '../../collections/StaffPageLayout'
import Submissions from '../../collections/Submissions'
import { holdBack, MOST_DEPTH, MOST_ROWS, withLimits } from '../../lib/anonymousReads'
import { shouldTrackPath } from '../../lib/posthog-config'
import { toPublicContent } from '../../lib/publicArticle'
import { redirectPathError } from '../../lib/redirects'
import { siteOrigins } from '../../lib/siteOrigins'
import { clientIp } from '../../utils/clientIp'

vi.mock('next/cache', () => ({ revalidatePath: () => {}, revalidateTag: () => {} }))
const as = (user: unknown) => ({ req: { user } }) as never

it.each([Layout, OpinionPageLayout, FeaturesPageLayout, StaffPageLayout])('a writer can’t delete $slug', (c) => {
  for (const user of [null, { roles: ['writer'] }, { roles: ['editor'] }]) expect(c.access!.delete!(as(user))).toBe(false)
  expect(c.access!.delete!(as({ roles: ['eic'] }))).toBe(true)
})

it.each([Submissions, EventSubmissions, DeviceTokens])('$slug only come in through the site’s own routes', (c) => {
  expect(c.access!.create!(as(null))).toBe(false)
})

it('photos can’t be SVGs', () => {
  const types = (Media.upload as { mimeTypes: string[] }).mimeTypes
  expect(types).toContain('image/jpeg')
  expect(types.some((t) => /svg|\*/.test(t))).toBe(false)
})

describe('what a stranger can ask for', () => {
  it('is held to a page at a time', () => {
    expect(holdBack({ limit: 0, depth: 10 })).toMatchObject({ limit: MOST_ROWS, depth: MOST_DEPTH, pagination: true })
    expect(holdBack({ limit: 99999, pagination: false })).toMatchObject({ limit: MOST_ROWS, pagination: true })
    expect(holdBack({ limit: -1 })).toMatchObject({ limit: MOST_ROWS })
    expect(holdBack({ limit: 200, depth: 1 })).toMatchObject({ limit: 200, depth: 1 })
  })
  it('isn’t held for staff or the site itself', async () => {
    const hook = withLimits([{ slug: 'x', fields: [] }])[0].hooks!.beforeOperation![0] as unknown as (a: unknown) => { limit: number }
    const args = { limit: 0 }
    expect(hook({ args, operation: 'read', req: { user: { id: 1 }, payloadAPI: 'REST' } })).toBe(args)
    expect(hook({ args, operation: 'read', req: { user: null, payloadAPI: 'local' } })).toBe(args)
    expect(hook({ args, operation: 'read', req: { user: null, payloadAPI: 'REST' } }).limit).toBe(MOST_ROWS)
  })
})

it('only the site itself can use somebody’s login', () => {
  expect(siteOrigins({ NODE_ENV: 'production' })).toEqual(['https://poly.rpi.edu'])
  expect(siteOrigins({ NODE_ENV: 'production' }).some((o) => o.includes('localhost'))).toBe(false)
})

it('a visitor can’t choose the address they’re counted by', () => {
  const ip = (f: string) => clientIp(new Headers({ 'x-forwarded-for': f }))
  expect(ip('1.2.3.4, 129.161.0.9, 10.10.10.14')).toBe('129.161.0.9')
  expect(ip('129.161.0.9')).toBe('129.161.0.9')
  expect(ip('10.10.10.5, 10.10.10.14')).toBe('10.10.10.5')
  expect(clientIp(new Headers())).toBe(null)
})

it('nothing is tracked where people write or send things in confidence', () => {
  for (const p of ['/submit', '/submit/', '/preview/12', '/newsroom/collections/users', '/secure', '/graph', '/admin']) expect(shouldTrackPath(p)).toBe(false)
  for (const p of ['/', '/news', '/news/2026/12/a-story', '/submitted-works']) expect(shouldTrackPath(p)).toBe(true)
})

it('people inside an article’s text lose everything private', () => {
  const user = { id: 3, firstName: 'A', lastName: 'B', email: 'a@x.edu', roles: ['admin'], sessions: [{ id: 's' }], slug: 'a-b' }
  const out = JSON.stringify(toPublicContent({ root: { children: [{ type: 'upload', fields: { caption: 'Hi', credit: [user] }, value: { id: 1, url: '/x.jpg', photographer: user } }] } }))
  for (const secret of ['a@x.edu', 'sessions', 'admin']) expect(out).not.toContain(secret)
  for (const kept of ['"firstName":"A"', '/x.jpg', '"caption":"Hi"', 'a-b']) expect(out).toContain(kept)
})

it('a short link can’t take over the site’s own addresses', () => {
  for (const p of ['graph', 'secure', 'typeset', 'ingest']) expect(redirectPathError(p)).toBeTruthy()
})
