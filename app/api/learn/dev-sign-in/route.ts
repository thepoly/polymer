import { randomUUID } from 'node:crypto'
import { NextRequest, NextResponse } from 'next/server'
import { getFieldsToSign, getPayload, jwtSign } from 'payload'
import config from '@/payload.config'
import { devSignInAllowed, devSignInSameOrigin } from '@/lib/learnDev'

const notFound = () => new NextResponse(null, { status: 404 })

// Local development only: signs the browser in as the first editor in chief
// without a password. See lib/learnDev.ts for the gates.
export async function POST(request: NextRequest) {
  if (!devSignInAllowed(request.headers) || !devSignInSameOrigin(request.headers)) return notFound()

  const payload = await getPayload({ config })
  const found = await payload.find({
    collection: 'users',
    where: { roles: { equals: 'eic' } },
    sort: 'id',
    limit: 1,
    depth: 0,
  })
  // The stored row, whole: Payload rewrites a user's roles and other lists on update,
  // so a partial write would drop them.
  const user = found.docs[0]
    ? await payload.db.findOne<(typeof found.docs)[number]>({
        collection: 'users',
        where: { id: { equals: found.docs[0].id } },
      })
    : null
  if (!user) return notFound()

  const collectionConfig = payload.collections.users.config
  const now = Date.now()
  const expires = new Date(now + collectionConfig.auth.tokenExpiration * 1000)

  // A real Payload session, the same shape a password login creates.
  let sid: string | undefined
  if (collectionConfig.auth.useSessions) {
    sid = randomUUID()
    const live = (user.sessions ?? []).filter((session) => new Date(session.expiresAt).getTime() > now)
    await payload.db.updateOne({
      collection: 'users',
      id: user.id,
      data: {
        ...user,
        sessions: [...live, { id: sid, createdAt: new Date(now).toISOString(), expiresAt: expires.toISOString() }],
        updatedAt: null,
      },
      returning: false,
    })
  }

  const { token } = await jwtSign({
    fieldsToSign: getFieldsToSign({
      collectionConfig,
      email: user.email,
      sid,
      user: { ...user, collection: 'users' },
    }),
    secret: payload.secret,
    tokenExpiration: collectionConfig.auth.tokenExpiration,
  })

  const response = NextResponse.json({ ok: true })
  response.cookies.set(`${payload.config.cookiePrefix}-token`, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    expires,
  })
  return response
}
