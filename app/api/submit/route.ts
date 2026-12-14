import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { checkRateLimit } from '@/utils/rateLimit'
import { clientIp } from '@/utils/clientIp'
import { isSubmissionKind, type SubmissionKind } from '@/lib/callouts'
import { dropFiles, keepFiles, MOST_BYTES, refusesFiles, type SubmissionFile } from '@/lib/submissionFiles'

const SUBMIT_RATE_LIMIT = 5
const SUBMIT_RATE_WINDOW_MS = 60_000
const TYPE = { tip: 'tip', letter: 'letter-to-the-editor', opinion: 'opinion' } as const

export const dynamic = 'force-dynamic'
export const maxDuration = 60

const refuse = (error: string, status = 400) => NextResponse.json({ error }, { status })

/** A tip has no headline of its own: it goes by its first words. */
const firstWords = (text: string) => {
  const line = text.replace(/\s+/g, ' ').trim()
  return line.length <= 70 ? line : `${line.slice(0, 70).replace(/\s+\S*$/, '')}…`
}

/** Everything readers send in: tips, letters, opinion pieces and events. Without a name it's anonymous, and nothing about the sender is kept. */
export async function POST(req: NextRequest) {
  const ip = clientIp(req.headers)
  const rl = checkRateLimit(`submit:${ip || 'anon'}`, SUBMIT_RATE_LIMIT, SUBMIT_RATE_WINDOW_MS)
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Too many submissions. Please try again later.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } },
    )
  }
  if (Number(req.headers.get('content-length')) > MOST_BYTES + 2 ** 20) return refuse('The files can be up to 25 MB altogether.', 413)

  let files: SubmissionFile[] = []
  try {
    const form = await req.formData()
    const say = (key: string, most: number) => {
      const value = form.get(key)
      return typeof value === 'string' ? value.trim().slice(0, most) : ''
    }
    const asked = form.get('kind') ?? 'opinion'
    if (!isSubmissionKind(asked)) return refuse('Please choose what you’re sending.')
    const kind: SubmissionKind = asked
    const anonymous = form.get('anonymous') === 'true'
    const name = anonymous ? '' : say('authorName', 200)
    const contact = anonymous ? '' : say('contact', 300)
    const content = say('content', 200_000)
    const title = say('title', 300) || (kind === 'tip' ? firstWords(content) : '')
    if (!title || !content || (!anonymous && (!name || !contact))) return refuse('Please fill in all required fields.')

    const payload = await getPayload({ config })

    if (kind === 'event') {
      const date = say('date', 10)
      const time = say('time', 60)
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date)) || !time) return refuse('Please fill in all required fields.')
      await payload.create({
        collection: 'event-submissions',
        data: { eventName: title, date, time, description: content, contactName: name || null, contactInfo: contact || null, status: 'new' },
        overrideAccess: true,
      })
      return NextResponse.json({ success: true })
    }

    const sent = form.getAll('files').filter((f): f is File => f instanceof File && f.size > 0)
    const wrong = refusesFiles(sent)
    if (wrong) return refuse(wrong)
    files = await keepFiles(sent)
    await payload.create({
      collection: 'submissions',
      data: { title, opinionType: TYPE[kind], authorName: name || null, contact: contact || null, content, files, status: 'new' },
      overrideAccess: true,
    })
    return NextResponse.json({ success: true })
  } catch (error) {
    await dropFiles(files).catch(() => {})
    // never what was sent, which may be in confidence
    console.error('Submission error:', error instanceof Error ? error.name : 'unknown')
    return refuse('Failed to submit. Please try again.', 500)
  }
}
