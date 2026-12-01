import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { checkRateLimit } from '@/utils/rateLimit'
import { emailProblem, normalizeEmail } from '@/lib/newsletterEmail'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const RATE_LIMIT = 5
const RATE_WINDOW_MS = 10 * 60_000
const SOURCES = new Set(['homepage'])

/**
 * Newsletter waitlist: stores a reader's email in `newsletter-signups`
 * (collections/NewsletterSignups.ts) until the newsletter launches.
 *
 * Answers `{ ok: true }` for a new email, an email already on the list, and a
 * filled honeypot alike, so the response doesn't reveal who has signed up.
 */
export async function POST(req: NextRequest) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
  const rl = checkRateLimit(`newsletter:${ip || 'anon'}`, RATE_LIMIT, RATE_WINDOW_MS)
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Too many tries. Please try again in a few minutes.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } },
    )
  }

  let body: { email?: unknown; source?: unknown; website?: unknown }
  try {
    body = (await req.json()) ?? {}
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 })
  }

  // Honeypot: a field people never see; bots that fill every field get a quiet "ok"
  if (typeof body.website === 'string' && body.website.trim()) {
    return NextResponse.json({ ok: true })
  }

  // The same check the form makes before sending (lib/newsletterEmail.ts)
  const raw = typeof body.email === 'string' ? body.email : ''
  const problem = emailProblem(raw)
  if (problem) return NextResponse.json({ error: problem }, { status: 400 })
  const email = normalizeEmail(raw)
  const source = typeof body.source === 'string' && SOURCES.has(body.source) ? body.source : 'homepage'

  let payload: Awaited<ReturnType<typeof getPayload>> | null = null
  const isStored = async () =>
    (
      await payload!.find({
        collection: 'newsletter-signups',
        where: { email: { equals: email } },
        limit: 1,
        depth: 0,
        pagination: false,
        overrideAccess: true,
      })
    ).docs.length > 0
  try {
    payload = await getPayload({ config })
    if (!(await isStored())) {
      await payload.create({
        collection: 'newsletter-signups',
        data: { email, source },
        depth: 0,
        overrideAccess: true,
      })
    }
    return NextResponse.json({ ok: true })
  } catch (err) {
    // Two sign-ups for one address at once can both pass the check and the
    // second hit the unique index. Payload's error wording varies, so look
    // again: if the address is there, the reader is on the list.
    if (payload && (await isStored().catch(() => false))) return NextResponse.json({ ok: true })
    console.error('[newsletter] sign-up failed', err)
    return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 })
  }
}
