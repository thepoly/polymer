import { randomUUID } from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'

/**
 * Files readers send in with a tip or an article. They're kept apart from the
 * media library, whose files anybody can open: these are only handed out by
 * /api/submission-files, to senior editors. Production sets SUBMISSION_FILES_DIR
 * to /var/www/polymer/shared/submissions, which lasts across deploys.
 */
const DIR = process.env.SUBMISSION_FILES_DIR || path.join(process.cwd(), '.submissions')

export const MOST_FILES = 5
export const MOST_BYTES = 25 * 2 ** 20
/** All of them together, so a stranger can't fill the server's disk. */
const ROOM = 2 * 2 ** 30

const TYPES: Record<string, string> = {
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif', webp: 'image/webp', avif: 'image/avif', heic: 'image/heic',
  pdf: 'application/pdf', txt: 'text/plain', rtf: 'application/rtf', doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', csv: 'text/csv', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  mp3: 'audio/mpeg', m4a: 'audio/mp4', wav: 'audio/wav', mp4: 'video/mp4', mov: 'video/quicktime', zip: 'application/zip',
}
export type SubmissionFile = { key: string; name: string; type: string; size: number }

const KEY = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
const typeOf = (name: string) => TYPES[path.extname(name).slice(1).toLowerCase()]

/** A submission's files, whatever is in the column. */
export const filesOf = (value: unknown): SubmissionFile[] =>
  Array.isArray(value) ? value.filter((f): f is SubmissionFile => Boolean(f) && typeof f.key === 'string' && KEY.test(f.key) && typeof f.name === 'string') : []

/** Why these can't be taken, or null. */
export function refusesFiles(files: File[]): string | null {
  if (files.length > MOST_FILES) return `Up to ${MOST_FILES} files can be sent at once.`
  if (files.reduce((n, f) => n + f.size, 0) > MOST_BYTES) return 'The files can be up to 25 MB altogether.'
  const odd = files.find((f) => !typeOf(f.name))
  return odd ? `“${odd.name}” isn’t a kind of file we can take.` : null
}

async function used(): Promise<number> {
  const names = await fs.readdir(DIR).catch(() => [] as string[])
  const sizes = await Promise.all(names.map((n) => fs.stat(path.join(DIR, n)).then((s) => s.size, () => 0)))
  return sizes.reduce((a, b) => a + b, 0)
}

export async function keepFiles(files: File[]): Promise<SubmissionFile[]> {
  if (!files.length) return []
  await fs.mkdir(DIR, { recursive: true, mode: 0o700 })
  if ((await used()) + files.reduce((n, f) => n + f.size, 0) > ROOM) throw new Error('no room for submission files')
  const kept: SubmissionFile[] = []
  try {
    for (const f of files) {
      const key = randomUUID()
      await fs.writeFile(path.join(DIR, key), Buffer.from(await f.arrayBuffer()), { mode: 0o600 })
      kept.push({ key, name: path.basename(f.name).replace(/[\u0000-\u001f"\\]/g, '').slice(0, 200), type: typeOf(f.name), size: f.size })
    }
  } catch (err) {
    await dropFiles(kept)
    throw err
  }
  return kept
}

export const readFile = (file: SubmissionFile) => fs.readFile(path.join(DIR, file.key))
export const dropFiles = (value: unknown) => Promise.all(filesOf(value).map((f) => fs.rm(path.join(DIR, f.key), { force: true })))
