import crypto from 'node:crypto'
import { parseCopySheet, pickCurrentTab, type CopyStory, type SheetRow } from './copySheetParse'

/**
 * Reads the copy desk's Google Sheet for the newsroom landing page's copy
 * feed (parsing is lib/copySheetParse.ts).
 *
 * Env:
 * - COPY_SHEET_SERVICE_ACCOUNT_JSON: the raw JSON key of a Google Cloud
 *   service account that has Viewer access to the sheet (read-only scope).
 * - COPY_SHEET_ID: the spreadsheet id from its URL.
 *
 * However many editors have the page open, Google is asked at most once per
 * CACHE_MS (two requests: the tab list, then the current tab's cells). When a
 * read fails after a good one, the last good copy is served with `staleSince`.
 */

export const COPY_FEED_REFRESH_MS = 30_000
const CACHE_MS = COPY_FEED_REFRESH_MS
const TIMEOUT_MS = 8_000
/** Rows read from the top of the tab: header block plus up to ~150 stories. */
const READ_RANGE = 'A1:S160'

export type CopyBoard =
  | {
      ok: true
      tab: string
      sheetUrl: string
      stories: CopyStory[]
      fetchedAt: string
      /** Set when the latest read failed and this is the last good copy. */
      staleSince?: string
    }
  | {
      ok: false
      reason: 'not-configured' | 'no-tab' | 'layout-changed' | 'error'
      message: string
      tab?: string
      sheetUrl?: string
      /** For 'layout-changed': the header row as found. */
      found?: string[]
      fetchedAt: string
    }

type ServiceAccount = { client_email: string; private_key: string }

let cachedToken: { token: string; expiresAt: number } | null = null
let cachedBoard: { board: CopyBoard; at: number } | null = null
let lastGood: Extract<CopyBoard, { ok: true }> | null = null
let inflight: Promise<CopyBoard> | null = null
let failingSince: string | null = null

function loadConfig(): { sa: ServiceAccount; sheetId: string } | null {
  const raw = process.env.COPY_SHEET_SERVICE_ACCOUNT_JSON
  const sheetId = process.env.COPY_SHEET_ID?.trim()
  if (!raw || !sheetId) return null
  try {
    const parsed = JSON.parse(raw) as Partial<ServiceAccount>
    if (!parsed.client_email || !parsed.private_key) return null
    return { sa: { client_email: parsed.client_email, private_key: parsed.private_key.replace(/\\n/g, '\n') }, sheetId }
  } catch {
    console.warn('[copy-sheet] COPY_SHEET_SERVICE_ACCOUNT_JSON is not valid JSON')
    return null
  }
}

function base64url(input: Buffer | string) {
  return (typeof input === 'string' ? Buffer.from(input) : input).toString('base64url')
}

async function accessToken(sa: ServiceAccount): Promise<string> {
  if (cachedToken && cachedToken.expiresAt - 60_000 > Date.now()) return cachedToken.token
  const now = Math.floor(Date.now() / 1000)
  const claims = {
    iss: sa.client_email,
    scope: 'https://www.googleapis.com/auth/spreadsheets.readonly',
    aud: 'https://oauth2.googleapis.com/token',
    iat: now,
    exp: now + 3600,
  }
  const unsigned = `${base64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))}.${base64url(JSON.stringify(claims))}`
  const signature = crypto.sign('RSA-SHA256', Buffer.from(unsigned), sa.private_key)
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${unsigned}.${base64url(signature)}` }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: 'no-store',
  })
  if (!res.ok) throw new Error(`Google sign-in failed (${res.status})`)
  const json = (await res.json()) as { access_token?: string; expires_in?: number }
  if (!json.access_token) throw new Error('Google sign-in returned no token')
  cachedToken = { token: json.access_token, expiresAt: Date.now() + (json.expires_in ?? 3600) * 1000 }
  return json.access_token
}

async function sheetsGet<T>(token: string, sheetId: string, query: string): Promise<T> {
  const res = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(sheetId)}?${query}`, {
    headers: { authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: 'no-store',
  })
  if (!res.ok) {
    if (res.status === 403 || res.status === 404) throw new Error(`The service account can't open the sheet (${res.status}). Share it with the account as Viewer.`)
    throw new Error(`Google Sheets answered ${res.status}`)
  }
  return (await res.json()) as T
}

type TabList = { sheets?: { properties?: { sheetId?: number; title?: string; index?: number; hidden?: boolean } }[] }
type TabGrid = { sheets?: { data?: { startRow?: number; rowData?: SheetRow[] }[] }[] }

async function readBoard(): Promise<CopyBoard> {
  const fetchedAt = new Date().toISOString()
  const config = loadConfig()
  if (!config) {
    return {
      ok: false,
      reason: 'not-configured',
      message: 'The copy feed isn’t connected: COPY_SHEET_SERVICE_ACCOUNT_JSON and COPY_SHEET_ID aren’t set on the server.',
      fetchedAt,
    }
  }
  const { sa, sheetId } = config
  const baseUrl = `https://docs.google.com/spreadsheets/d/${sheetId}/edit`
  const token = await accessToken(sa)

  const list = await sheetsGet<TabList>(token, sheetId, 'fields=sheets.properties(sheetId,title,index,hidden)')
  const tab = pickCurrentTab((list.sheets ?? []).map((s) => s.properties ?? {}))
  if (!tab?.title) {
    return { ok: false, reason: 'no-tab', message: 'The copy sheet has no week tab yet.', sheetUrl: baseUrl, fetchedAt }
  }
  const sheetUrl = `${baseUrl}#gid=${tab.sheetId ?? 0}`

  const range = `'${tab.title.replace(/'/g, "''")}'!${READ_RANGE}`
  const fields = 'sheets.data(startRow,rowData.values(formattedValue,effectiveValue,hyperlink,chipRuns,textFormatRuns.format.link))'
  const grid = await sheetsGet<TabGrid>(
    token,
    sheetId,
    `includeGridData=true&ranges=${encodeURIComponent(range)}&fields=${encodeURIComponent(fields)}`,
  )
  const data = grid.sheets?.[0]?.data?.[0]
  const parsed = parseCopySheet(data?.rowData ?? [], (data?.startRow ?? 0) + 1)
  if (!parsed.ok) {
    return {
      ok: false,
      reason: 'layout-changed',
      message: `The columns on the ${tab.title} tab don’t match the copy sheet template, so the feed won’t guess which is which.`,
      tab: tab.title,
      sheetUrl,
      found: parsed.found,
      fetchedAt,
    }
  }
  return { ok: true, tab: tab.title, sheetUrl, stories: parsed.stories, fetchedAt }
}

/** The copy board, at most CACHE_MS old. Never throws. */
export async function getCopyBoard(): Promise<CopyBoard> {
  if (cachedBoard && Date.now() - cachedBoard.at < CACHE_MS) return cachedBoard.board
  if (inflight) return inflight

  inflight = (async () => {
    let board: CopyBoard
    try {
      board = await readBoard()
      failingSince = null
      if (board.ok) lastGood = board
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Couldn’t read the copy sheet.'
      console.error('[copy-sheet]', message)
      failingSince ??= new Date().toISOString()
      // lastGood.fetchedAt still says when its copy was read.
      board = lastGood
        ? { ...lastGood, staleSince: failingSince }
        : { ok: false, reason: 'error', message, fetchedAt: new Date().toISOString() }
    }
    cachedBoard = { board, at: Date.now() }
    return board
  })().finally(() => {
    inflight = null
  })
  return inflight
}
