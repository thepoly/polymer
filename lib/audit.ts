import type { CollectionConfig, GlobalConfig, Payload, PayloadRequest } from 'payload'
import { getContentPlainText } from '@/utils/getContentPlainText'

/**
 * The website's half of the audit log: who changed what, and what it was
 * before. Newsroom (RonanHevenor/typeset-cloud) shows it with its own half at
 * /secure?audit, asking GET /api/audit with the reader's login.
 *
 * Rows go in the plain table `audit_events` and nothing here changes or removes
 * one. It isn't a Payload collection on purpose: no screen or API can edit it.
 * `withAudit` puts the hooks on every collection and global, so a new one is
 * recorded without anybody remembering to.
 */
export type AuditEvent = {
  user?: unknown
  action: string
  kind: string
  subject?: string | number | null
  title?: string | null
  what?: Record<string, unknown>
  via?: string | null
}

// Page layouts get a log of their own when they move to Newsroom. The other two
// aren't anybody's doing (readers' phones) or can't change any more.
const LEFT_OUT = new Set(['layout', 'opinion-page-layout', 'features-page-layout', 'sports-page-layout', 'staff-page-layout', 'device-tokens', 'learn-suggestions'])
// Bookkeeping, things worked out from other fields, and anything secret.
const UNSAID = new Set(['id', 'updatedAt', 'createdAt', 'lastModifiedBy', 'plainTitle', 'plainContent', 'latestVersion', 'password', 'hash', 'salt', 'sessions', 'resetPasswordToken', 'resetPasswordExpiration', 'loginAttempts', 'lockUntil', 'apiKey', 'apiKeyIndex', 'enableAPIKey', '_verificationToken', 'sizes', 'thumbnailURL', 'url', 'globalType', 'collection', '_strategy'])
const LONG = 400

// Nothing in the log can ever be taken out, so what a reader wrote and who they
// are stay out of it: only that something came, and what was done with it.
const SENT_IN = new Set(['submissions', 'event-submissions'])
const SENT_IN_SAID = new Set(['status', 'opinionType'])

type Doc = Record<string, unknown>
const isDoc = (v: unknown): v is Doc => typeof v === 'object' && v !== null && !Array.isArray(v)

/** A field's value as a few words or a small piece of JSON. */
function brief(value: unknown): unknown {
  if (value === undefined || value === null || value === '') return null
  if (typeof value === 'string') return value.length > LONG ? value.slice(0, LONG) + '…' : value
  if (typeof value !== 'object') return value
  if (isDoc(value) && 'root' in value) return brief(getContentPlainText(value))
  if (isDoc(value) && 'id' in value) return brief(nameOf(value)) ?? value.id
  if (Array.isArray(value) && value.length <= 20) {
    const items = value.map(brief)
    if (JSON.stringify(items).length <= LONG * 2) return items
  }
  const text = JSON.stringify(value)
  return text.length > LONG ? text.slice(0, LONG) + '…' : value
}

export function nameOf(doc: Doc | null | undefined): string | null {
  if (!doc) return null
  const full = [doc.firstName, doc.lastName].filter(Boolean).join(' ')
  const own = full || doc.plainTitle || doc.title || doc.eventName || doc.name || doc.path || doc.filename || doc.email
  return isDoc(own) ? getContentPlainText(own) || null : own ? String(own) : null
}

function changes(was: Doc | null | undefined, now: Doc | null | undefined): Record<string, [unknown, unknown]> {
  const what: Record<string, [unknown, unknown]> = {}
  for (const key of new Set([...Object.keys(was ?? {}), ...Object.keys(now ?? {})])) {
    if (UNSAID.has(key)) continue
    const a = was?.[key] ?? null
    const b = now?.[key] ?? null
    // What's saved may be given back with its relations filled in or not.
    const flat = (v: unknown) => JSON.stringify(v, (k, x) => (k !== '' && k !== 'root' && isDoc(x) && 'id' in x && ('updatedAt' in x || 'createdAt' in x) ? x.id : x))
    if (flat(isDoc(a) && 'updatedAt' in a ? a.id : a) === flat(isDoc(b) && 'updatedAt' in b ? b.id : b)) continue
    what[key] = [brief(a), brief(b)]
  }
  return what
}

type Pool = { query: (text: string, values?: unknown[]) => Promise<{ rows: Doc[] }> }
const poolOf = (payload: Payload) => (payload.db as unknown as { pool?: Pool }).pool

/** Writes one down. It never stops what it's about: a log that can't be written is said in the server's own. */
export async function record(payload: Payload, event: AuditEvent): Promise<void> {
  try {
    const user = isDoc(event.user) ? event.user : null
    await poolOf(payload)?.query(
      'INSERT INTO "audit_events" ("user_id", "user_name", "action", "kind", "subject", "title", "what", "via") VALUES ($1, $2, $3, $4, $5, $6, $7, $8)',
      [user ? String(user.id) : null, nameOf(user), event.action, event.kind, event.subject == null ? null : String(event.subject), event.title?.slice(0, 300) ?? null, JSON.stringify(event.what ?? {}), event.via ?? null],
    )
  } catch (err) {
    console.error('[audit] not recorded:', event.action, event.kind, event.subject, err)
  }
}

const viaOf = (req: PayloadRequest) => (req.headers?.get?.('x-newsroom') ? 'newsroom' : null)
const imported = (req: PayloadRequest) => (req.context as { legacyImport?: boolean } | undefined)?.legacyImport === true

/** A tip is never named by its words. */
const titleOf = (kind: string, doc: Doc | null | undefined) => (kind === 'submissions' && doc?.opinionType === 'tip' ? 'a tip' : nameOf(doc))

/** What a change to something comes to, in a word. */
function actionOf(kind: string, operation: string, was: Doc | undefined, now: Doc, what: Record<string, unknown>): string {
  if (operation === 'create') return now._status === 'published' ? 'publish' : 'create'
  if ('_status' in what) return now._status === 'published' ? 'publish' : 'unpublish'
  if (kind === 'users' && 'roles' in what) return 'roles'
  if (kind === 'users' && 'retired' in what) return now.retired ? 'retire' : 'unretire'
  if (now._status === 'published' && was?._status === 'published') return 'update'
  return 'change'
}

function audited(collection: CollectionConfig): CollectionConfig {
  if (LEFT_OUT.has(collection.slug)) return collection
  const kind = collection.slug
  const hooks = collection.hooks ?? {}
  return {
    ...collection,
    hooks: {
      ...hooks,
      beforeChange: [
        ...(hooks.beforeChange ?? []),
        ({ data, operation, originalDoc, req }) => {
          // The password itself is never seen here, only that there's a new one.
          if (kind === 'users' && operation === 'update' && data?.password && data.retired === originalDoc?.retired) req.context.auditPassword = true
          return data
        },
      ],
      afterChange: [
        ...(hooks.afterChange ?? []),
        async ({ doc, previousDoc, operation, req }) => {
          if (imported(req)) return
          const what = changes(operation === 'create' ? null : previousDoc, doc)
          if (req.context.auditPassword) {
            what.password = [null, 'Changed']
            delete req.context.auditPassword
          }
          if (SENT_IN.has(kind)) {
            for (const key of Object.keys(what)) {
              if (SENT_IN_SAID.has(key)) continue
              if (operation === 'create') delete what[key]
              else what[key] = [null, 'Changed']
            }
          }
          if (Object.keys(what).length === 0) return
          let action = actionOf(kind, operation, previousDoc, doc, what)
          // A draft saved over a published article leaves what readers see alone.
          if (action === 'unpublish' && kind === 'articles') {
            const live = await req.payload.findByID({ collection: 'articles', id: doc.id, depth: 0, draft: false, overrideAccess: true, disableErrors: true, select: { _status: true }, req })
            if (live?._status === 'published') action = 'change'
          }
          await record(req.payload, { user: req.user, action, kind, subject: doc.id, title: titleOf(kind, doc), what, via: viaOf(req) })
        },
      ],
      afterDelete: [
        ...(hooks.afterDelete ?? []),
        async ({ doc, req }) => {
          await record(req.payload, { user: req.user, action: 'delete', kind, subject: doc?.id, title: titleOf(kind, doc), via: viaOf(req) })
        },
      ],
      ...(collection.auth
        ? {
            afterLogin: [...(hooks.afterLogin ?? []), async ({ user, req }) => record(req.payload, { user, action: 'login', kind: 'session', subject: user.id, title: nameOf(user as unknown as Doc) })],
            afterLogout: [...(hooks.afterLogout ?? []), async ({ req }) => record(req.payload, { user: req.user, action: 'logout', kind: 'session', subject: req.user?.id, title: nameOf(req.user as unknown as Doc) })],
          }
        : {}),
    },
  }
}

function auditedGlobal(global: GlobalConfig): GlobalConfig {
  const hooks = global.hooks ?? {}
  return {
    ...global,
    hooks: {
      ...hooks,
      afterChange: [
        ...(hooks.afterChange ?? []),
        async ({ doc, previousDoc, req }) => {
          const what = changes(previousDoc, doc)
          if (Object.keys(what).length > 0) await record(req.payload, { user: req.user, action: 'change', kind: 'setting', subject: global.slug, title: typeof global.label === 'string' ? global.label : global.slug, what })
        },
      ],
    },
  }
}

/** Puts the log's hooks on everything in the config. */
export const withAudit = (parts: { collections: CollectionConfig[]; globals: GlobalConfig[] }) => ({
  collections: parts.collections.map(audited),
  globals: parts.globals.map(auditedGlobal),
})

/** What a refused request was for, as words the thing's name goes after. */
function triedOf(req: PayloadRequest): string {
  const status = isDoc(req.data) ? req.data._status : null
  if (status === 'published') return 'publish'
  return req.method === 'DELETE' ? 'delete' : req.method === 'POST' ? 'create' : 'change'
}

/** Somebody signed in who was told no. */
export async function recordRefusal({ error, req, collection }: { error: Error; req: PayloadRequest; collection?: { slug: string } | null }): Promise<void> {
  const status = (error as Error & { status?: number }).status
  if (status !== 403 || !req.user || req.method === 'GET') return
  const id = req.routeParams?.id as string | undefined
  const about = collection && id ? await req.payload.findByID({ collection: collection.slug as 'articles', id, depth: 0, disableErrors: true }).catch(() => null) : null
  await record(req.payload, { user: req.user, action: 'denied', kind: collection?.slug ?? 'website', subject: id, title: titleOf(collection?.slug ?? '', about as Doc | null), what: { tried: triedOf(req), said: error.message }, via: viaOf(req) })
}

const FAR = Date.UTC(9999, 0)
const shown = (r: Doc) => ({ ...r, id: Number(r.id), at: new Date(r.at as string).getTime() })

/**
 * A run of events, newest first: the last ones before a moment, or the first ones after it. Whatever happened in the
 * same millisecond as the last one comes too, so the next run can go on from that moment.
 */
export async function readAudit(payload: Payload, { before, after, limit }: { before?: number; after?: number; limit: number }) {
  const pool = poolOf(payload)
  if (!pool) return { events: [], more: false }
  const up = after !== undefined
  const side = up ? ['>', 'ASC', '<='] : ['<', 'DESC', '>=']
  const from = new Date(Math.min(Math.max(up ? after : (before ?? FAR), 0), FAR)).toISOString()
  const n = Math.min(500, Math.max(1, Math.floor(limit)))
  const { rows } = await pool.query(
    `WITH "run" AS (SELECT "at" FROM "audit_events" WHERE "at" ${side[0]} $1 ORDER BY "at" ${side[1]} LIMIT ${n})
     SELECT "id", "at", "user_id", "user_name", "action", "kind", "subject", "title", "what", "via" FROM "audit_events"
     WHERE "at" ${side[0]} $1 AND "at" ${side[2]} (SELECT ${up ? 'max' : 'min'}("at") FROM "run") ORDER BY "at" DESC, "id" DESC`,
    [from],
  )
  return { events: rows.map(shown), more: rows.length >= n }
}

/** The first and last moment in each month (UTC) that has anything, which is enough to tell the months anywhere. */
export async function auditMonths(payload: Payload): Promise<[number, number][]> {
  const result = await poolOf(payload)?.query(`SELECT min("at") AS "a", max("at") AS "b" FROM "audit_events" GROUP BY date_trunc('month', "at" AT TIME ZONE 'UTC')`)
  return (result?.rows ?? []).map((r) => [new Date(r.a as string).getTime(), new Date(r.b as string).getTime()])
}
