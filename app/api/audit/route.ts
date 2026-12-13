import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { auditMonths, readAudit } from '@/lib/audit'

export const dynamic = 'force-dynamic'

/** The website's half of the audit log, for admins and senior editors. Newsroom asks for it. */
export async function GET(req: Request) {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: req.headers })
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!user.roles?.some((role) => ['admin', 'eic'].includes(role))) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  const q = new URL(req.url).searchParams
  const headers = { 'Cache-Control': 'no-store' }
  if (q.has('months')) return NextResponse.json({ months: await auditMonths(payload) }, { headers })
  const time = (name: string) => (q.has(name) && Number.isFinite(Number(q.get(name))) ? Number(q.get(name)) : undefined)
  return NextResponse.json(await readAudit(payload, { before: time('before'), after: time('after'), limit: Number(q.get('limit')) || 100 }), { headers })
}
