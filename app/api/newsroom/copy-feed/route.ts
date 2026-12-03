import { NextResponse } from 'next/server'
import { getPayload } from 'payload'

import configPromise from '@payload-config'
import { getCopyBoard } from '@/lib/copySheet'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * The copy feed for the newsroom landing page, which polls this every 30
 * seconds. Signed-in staff only: the sheet lists who is reading what.
 */
export async function GET(request: Request) {
  const payload = await getPayload({ config: configPromise })
  const { user } = await payload.auth({ headers: request.headers })
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: { 'Cache-Control': 'no-store' } })
  }
  return NextResponse.json(await getCopyBoard(), { headers: { 'Cache-Control': 'no-store' } })
}
