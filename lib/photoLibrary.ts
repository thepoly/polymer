import { sql, type PostgresAdapter } from '@payloadcms/db-postgres'
import type { Payload } from 'payload'
import type { SQL } from '@payloadcms/db-postgres/drizzle'
import { NEWSROOM } from '@/components/Newsroom/routes'
import { looksLikeFilename } from './photoText'
import { fileSizeText, PHOTOS_PER_PAGE, searchWords, type PhotoQuery } from './photos'

/**
 * The Photos page's data: one page of the library, the filter counts, where
 * each photo on the page is used, and the staff list for credits.
 *
 * "Used" means: an article's lead photo or a photo anywhere in its body (inline,
 * gallery, carousel), a write-in author's photo, a live blog's hero or a photo
 * in its updates or summary, a staff headshot, the Get Involved page photo, or
 * a submission's photo. A photo can only be in an article body saved after it
 * was uploaded, so the body scan reads only articles saved since the oldest
 * photo being asked about; legacy articles nobody has touched are skipped.
 */

export type PhotoUse = { kind: 'story' | 'live' | 'author' | 'headshot' | 'get-involved' | 'submission'; label: string; href: string | null; draft: boolean }

export type PhotoItem = {
  id: number
  thumb: string | null
  /** The original, full size. */
  original: string | null
  isArchive: boolean
  filename: string | null
  caption: string
  /** What the photo is called when it has no caption: older alt text or the filename. */
  label: string
  hasDescription: boolean
  creditId: number | null
  creditName: string | null
  shoot: string | null
  takenOnText: string
  uploadedText: string
  uploadedAt: string
  width: number | null
  height: number | null
  sizeText: string
  /** Null on the old site's photos, where usage isn't worked out. */
  uses: PhotoUse[] | null
}

export type PhotoCounts = { uploads: number; archive: number; mine: number; noCredit: number; noCaption: number; unused: number }

export type PhotoLibrary = {
  photos: PhotoItem[]
  total: number
  pages: number
  counts: PhotoCounts
  /** Everyone who can be credited: current staff plus anyone already credited. */
  staff: { id: number; name: string; retired: boolean }[]
}

type Row = {
  id: number
  filename: string | null
  card: string | null
  source_url: string | null
  caption: string | null
  description: string | null
  title: string | null
  alt: string | null
  width: string | number | null
  height: string | number | null
  filesize: string | number | null
  shoot: string | null
  taken_on: Date | string | null
  created_at: Date | string
  photographer_id: number | null
  first_name: string | null
  last_name: string | null
  write_in_photographer: string | null
  total: string | number
}

/** Media ids in a Lexical document column: upload nodes, and gallery / carousel images. */
function idsIn(column: SQL) {
  return sql`
    select case
      when jsonb_typeof(v) = 'number' then (v #>> '{}')::numeric::int
      when jsonb_typeof(v) = 'object' and (v ->> 'id') ~ '^[0-9]+$' then (v ->> 'id')::int
    end as id
    from jsonb_path_query(${column}, 'lax $.** ? (@.type == "upload" && @.relationTo == "media").value') v
    union all
    select case
      when jsonb_typeof(v) = 'number' then (v #>> '{}')::numeric::int
      when jsonb_typeof(v) = 'object' and (v ->> 'id') ~ '^[0-9]+$' then (v ->> 'id')::int
    end
    from jsonb_path_query(${column}, 'lax $.**.images[*].image') v
  `
}

/** Every photo used anywhere, for the "Not used" filter and count. */
const USED = sql`
  select featured_image_id as id from articles where featured_image_id is not null
  union select photo_id from articles_write_in_authors where photo_id is not null
  union select hero_id from live_articles where hero_id is not null
  union select headshot_id from users where headshot_id is not null
  union select photo_id from get_involved_page where photo_id is not null
  union select featured_image_id from submissions where featured_image_id is not null
  union select x.id from articles a cross join lateral (${idsIn(sql`a.content`)}) x
    where a.updated_at >= (select coalesce(min(created_at), now()) from media where source_url is null) and x.id is not null
  union select x.id from live_articles_updates u cross join lateral (${idsIn(sql`u.body`)}) x where x.id is not null
  union select x.id from live_articles_summary s cross join lateral (${idsIn(sql`s.body`)}) x where x.id is not null
`

function filters(query: PhotoQuery, meId: number): SQL {
  const parts: SQL[] = [query.tab === 'archive' ? sql`m.source_url is not null` : sql`m.source_url is null`]
  for (const w of searchWords(query.q)) {
    const like = `%${w}%`
    parts.push(sql`(
      coalesce(m.caption, '') || ' ' || coalesce(m.description, '') || ' ' || coalesce(m.title, '') || ' ' ||
      coalesce(m.alt, '') || ' ' || coalesce(m.filename, '') || ' ' || coalesce(m.shoot, '') || ' ' ||
      coalesce(u.first_name, '') || ' ' || coalesce(u.last_name, '') || ' ' || coalesce(m.write_in_photographer, '')
    ) ilike ${like}`)
  }
  if (query.who === 'me') parts.push(sql`m.photographer_id = ${meId}`)
  else if (typeof query.who === 'number') parts.push(sql`m.photographer_id = ${query.who}`)
  if (query.need === 'credit') parts.push(sql`m.photographer_id is null and coalesce(trim(m.write_in_photographer), '') = ''`)
  if (query.need === 'caption') parts.push(sql`coalesce(trim(m.caption), '') = ''`)
  if (query.need === 'unused') parts.push(sql`m.id not in (select id from used where id is not null)`)
  return sql.join(parts, sql` and `)
}

export async function getPhotoLibrary(payload: Payload, meId: number, query: PhotoQuery): Promise<PhotoLibrary> {
  const db = (payload.db as unknown as PostgresAdapter).drizzle
  const offset = (query.page - 1) * PHOTOS_PER_PAGE

  const [pageResult, countResult, staffResult] = await Promise.all([
    db.execute(sql`
      with used as (${USED})
      select m.id, m.filename, m.sizes_card_filename as card, m.source_url, m.caption, m.description, m.title, m.alt,
        m.width, m.height, m.filesize, m.shoot, m.taken_on, m.created_at, m.photographer_id,
        u.first_name, u.last_name, m.write_in_photographer, count(*) over () as total
      from media m left join users u on u.id = m.photographer_id
      where ${filters(query, meId)}
      order by m.created_at desc, m.id desc
      limit ${PHOTOS_PER_PAGE} offset ${offset}
    `),
    db.execute(sql`
      with used as (${USED})
      select
        count(*) filter (where source_url is null) as uploads,
        count(*) filter (where source_url is not null) as archive,
        count(*) filter (where source_url is null and photographer_id = ${meId}) as mine,
        count(*) filter (where source_url is null and photographer_id is null and coalesce(trim(write_in_photographer), '') = '') as no_credit,
        count(*) filter (where source_url is null and coalesce(trim(caption), '') = '') as no_caption,
        count(*) filter (where source_url is null and id not in (select id from used where id is not null)) as unused
      from media
    `),
    db.execute(sql`
      select u.id, u.first_name, u.last_name, coalesce(u.retired, false) as retired
      from users u
      where coalesce(u.retired, false) = false or exists (select 1 from media m where m.photographer_id = u.id)
      order by u.last_name, u.first_name
    `),
  ])

  const rows = pageResult.rows as unknown as Row[]
  const total = rows.length ? Number(rows[0].total) : 0
  const uses = query.tab === 'uploads' ? await usesOf(db, rows) : new Map<number, PhotoUse[]>()
  const now = new Date()

  const c = countResult.rows[0] as Record<string, string | number>
  return {
    photos: rows.map((r) => toItem(r, uses, query.tab === 'archive', now)),
    total,
    pages: Math.max(1, Math.ceil(total / PHOTOS_PER_PAGE)),
    counts: {
      uploads: Number(c.uploads),
      archive: Number(c.archive),
      mine: Number(c.mine),
      noCredit: Number(c.no_credit),
      noCaption: Number(c.no_caption),
      unused: Number(c.unused),
    },
    staff: (staffResult.rows as unknown as { id: number; first_name: string; last_name: string; retired: boolean }[]).map((s) => ({
      id: Number(s.id),
      name: `${s.first_name ?? ''} ${s.last_name ?? ''}`.trim(),
      retired: Boolean(s.retired),
    })),
  }
}

type UseRow = { media_id: number; kind: PhotoUse['kind']; ref: number | null; label: string | null; status: string | null }

async function usesOf(db: PostgresAdapter['drizzle'], rows: Row[]): Promise<Map<number, PhotoUse[]>> {
  const map = new Map<number, PhotoUse[]>()
  if (rows.length === 0) return map
  const ids = `{${rows.map((r) => Number(r.id)).join(',')}}`
  const since = rows.reduce((min, r) => (new Date(r.created_at) < min ? new Date(r.created_at) : min), new Date())

  const result = await db.execute(sql`
    with ids as (select unnest(${ids}::int[]) as id),
    body as (
      select distinct a.id as ref, x.id as media_id
      from articles a cross join lateral (${idsIn(sql`a.content`)}) x
      where a.updated_at >= ${since.toISOString()}::timestamptz and x.id in (select id from ids)
    )
    select a.featured_image_id as media_id, 'story' as kind, a.id as ref, a.plain_title as label, a._status::text as status
      from articles a where a.featured_image_id in (select id from ids)
    union
    select b.media_id, 'story', a.id, a.plain_title, a._status::text from body b join articles a on a.id = b.ref
    union
    select w.photo_id, 'author', a.id, w.name || ' · ' || coalesce(a.plain_title, ''), a._status::text
      from articles_write_in_authors w join articles a on a.id = w._parent_id where w.photo_id in (select id from ids)
    union
    select l.hero_id, 'live', l.id, l.plain_title, l._status::text from live_articles l where l.hero_id in (select id from ids)
    union
    select x.id, 'live', l.id, l.plain_title, l._status::text
      from live_articles_updates u join live_articles l on l.id = u._parent_id cross join lateral (${idsIn(sql`u.body`)}) x
      where x.id in (select id from ids)
    union
    select x.id, 'live', l.id, l.plain_title, l._status::text
      from live_articles_summary s join live_articles l on l.id = s._parent_id cross join lateral (${idsIn(sql`s.body`)}) x
      where x.id in (select id from ids)
    union
    select u.headshot_id, 'headshot', u.id, u.first_name || ' ' || u.last_name, null from users u where u.headshot_id in (select id from ids)
    union
    select g.photo_id, 'get-involved', null, 'Get involved page', null from get_involved_page g where g.photo_id in (select id from ids)
    union
    select s.featured_image_id, 'submission', s.id, s.title, null from submissions s where s.featured_image_id in (select id from ids)
  `)

  for (const r of result.rows as unknown as UseRow[]) {
    const id = Number(r.media_id)
    const list = map.get(id) ?? []
    list.push(toUse(r))
    map.set(id, list)
  }
  // Stories first, then live blogs, then the rest
  const order: PhotoUse['kind'][] = ['story', 'live', 'author', 'headshot', 'get-involved', 'submission']
  for (const list of map.values()) list.sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind) || a.label.localeCompare(b.label))
  return map
}

function toUse(r: UseRow): PhotoUse {
  const ref = r.ref == null ? null : Number(r.ref)
  const draft = r.status === 'draft'
  switch (r.kind) {
    case 'story':
      return { kind: 'story', label: r.label || 'Untitled story', href: `${NEWSROOM}/collections/articles/${ref}`, draft }
    case 'author':
      return { kind: 'author', label: r.label || 'Write-in author', href: `${NEWSROOM}/collections/articles/${ref}`, draft }
    case 'live':
      return { kind: 'live', label: r.label || 'Untitled live blog', href: `${NEWSROOM}/collections/live-articles/${ref}`, draft }
    case 'headshot':
      return { kind: 'headshot', label: `${r.label ?? 'Staff'}’s headshot`, href: `${NEWSROOM}/collections/users/${ref}`, draft: false }
    case 'get-involved':
      return { kind: 'get-involved', label: 'Get involved page', href: `${NEWSROOM}/globals/get-involved-page`, draft: false }
    case 'submission':
      return { kind: 'submission', label: r.label || 'Submission', href: `${NEWSROOM}/collections/submissions/${ref}`, draft: false }
  }
}

function toItem(r: Row, uses: Map<number, PhotoUse[]>, isArchive: boolean, now: Date): PhotoItem {
  const file = (name: string | null) => (name ? `/api/media/file/${encodeURIComponent(name)}` : null)
  const original = r.filename ? file(r.filename) : r.source_url
  const creditName = r.photographer_id
    ? `${r.first_name ?? ''} ${r.last_name ?? ''}`.trim() || 'Staff'
    : r.write_in_photographer?.trim() || null
  const caption = (r.caption ?? '').trim()
  const older = [r.alt, r.title].map((v) => (v ?? '').trim()).find((v) => v && !looksLikeFilename(v, { filename: r.filename, sourceUrl: r.source_url }))
  const createdAt = new Date(r.created_at)
  return {
    id: Number(r.id),
    thumb: file(r.card) ?? original,
    original,
    isArchive,
    filename: r.filename ?? (r.source_url ? r.source_url.split('/').pop() ?? null : null),
    caption,
    label: caption || older || r.filename || (r.source_url?.split('/').pop() ?? `Photo ${r.id}`),
    hasDescription: Boolean(r.description?.trim()),
    creditId: r.photographer_id ? Number(r.photographer_id) : null,
    creditName,
    shoot: r.shoot?.trim() || null,
    takenOnText: r.taken_on ? dayText(new Date(r.taken_on), now) : '',
    uploadedText: dayText(createdAt, now),
    uploadedAt: createdAt.toISOString(),
    width: r.width == null ? null : Number(r.width),
    height: r.height == null ? null : Number(r.height),
    sizeText: fileSizeText(r.filesize == null ? null : Number(r.filesize)),
    uses: isArchive ? null : uses.get(Number(r.id)) ?? [],
  }
}

const TZ = 'America/New_York'
const dayFmt = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: TZ })
const dayYearFmt = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: TZ })
const yearFmt = new Intl.DateTimeFormat('en-US', { year: 'numeric', timeZone: TZ })
const ymdFmt = new Intl.DateTimeFormat('en-CA', { timeZone: TZ })

/** "Today", "Yesterday", "Nov 25", or "Mar 4, 2024" for another year (New York days). */
function dayText(d: Date, now: Date): string {
  if (Number.isNaN(d.getTime())) return ''
  const day = ymdFmt.format(d)
  if (day === ymdFmt.format(now)) return 'Today'
  if (day === ymdFmt.format(new Date(now.getTime() - 86_400_000))) return 'Yesterday'
  return yearFmt.format(d) === yearFmt.format(now) ? dayFmt.format(d) : dayYearFmt.format(d)
}
