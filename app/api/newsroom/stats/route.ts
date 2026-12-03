import { NextResponse } from 'next/server'
import { getPayload } from 'payload'

import configPromise from '@payload-config'
import { getReaderStats, readerStatsConfigured } from '@/lib/readerStats'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const NO_STORE = { 'Cache-Control': 'no-store' }

/**
 * Reader stats for the newsroom landing page (lib/readerStats.ts). Signed-in
 * staff only. `{ stats: null, configured: false }` when PostHog's query key
 * isn't set; `{ stats: null, configured: true }` when PostHog can't be
 * reached and nothing has been fetched yet.
 */
export async function GET(request: Request) {
  const payload = await getPayload({ config: configPromise })
  const { user } = await payload.auth({ headers: request.headers })
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE })
  return NextResponse.json({ stats: await getReaderStats(), configured: readerStatsConfigured() }, { headers: NO_STORE })
}
