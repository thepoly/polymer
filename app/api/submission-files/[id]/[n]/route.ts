import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { isSeniorEditor } from '@/lib/submissionAccess'
import { filesOf, readFile } from '@/lib/submissionFiles'

export const dynamic = 'force-dynamic'

const SHOWN = new Set(['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/avif'])
const no = (status: number) => new NextResponse(null, { status })

/** One of the files a reader sent in, for senior editors. Only pictures open in the browser; the rest are downloaded. */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string; n: string }> }) {
  const { id, n } = await params
  if (!/^\d+$/.test(id) || !/^\d$/.test(n)) return no(404)
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: req.headers })
  if (!user) return no(401)
  if (!isSeniorEditor(user as Parameters<typeof isSeniorEditor>[0])) return no(403)
  const doc = await payload.findByID({ collection: 'submissions', id: Number(id), depth: 0, disableErrors: true })
  const file = filesOf(doc?.files)[Number(n)]
  const bytes = file && (await readFile(file).catch(() => null))
  if (!bytes) return no(404)
  return new NextResponse(new Uint8Array(bytes), {
    headers: {
      'Content-Type': file.type,
      'Content-Length': String(bytes.length),
      'Content-Disposition': `${SHOWN.has(file.type) ? 'inline' : 'attachment'}; filename*=UTF-8''${encodeURIComponent(file.name).replace(/['()*]/g, (c) => '%' + c.charCodeAt(0).toString(16))}`,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; sandbox",
    },
  })
}
