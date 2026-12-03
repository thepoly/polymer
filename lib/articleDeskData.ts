import { sql, type PostgresAdapter } from '@payloadcms/db-postgres'
import type { SQL } from '@payloadcms/db-postgres/drizzle'
import type { Payload } from 'payload'
import { ARTICLES_PER_PAGE, shortName, type ArticleQuery, type ArticleSection, type ArticleStatus } from './articleDesk'
import { slugFromQuery } from './newsroomSearch'
import { searchWords } from './photos'
import { semesterOf } from './readerStats'

/**
 * The Articles page's data: one page of stories and the counts above them.
 *
 * Each story is shown as its latest save, as Payload's own list shows it: a
 * published story with a newer draft shows the draft's headline, section and
 * byline, and is "changed". Stories with no version rows (none today, but
 * possible for imports) fall back to the article row.
 */

export type ArticleItem = {
  id: number
  title: string
  kicker: string | null
  section: ArticleSection | null
  status: ArticleStatus
  breaking: boolean
  byline: string
  publishedText: string
  editedText: string
  editedBy: string | null
}

export type ArticleStats = {
  published: number
  publishedWeek: number
  drafts: number
  /** When the longest-untouched draft was last saved. */
  oldestDraftText: string
  changed: number
  semester: number
  semesterSince: string
  semesterBySection: Record<ArticleSection, number>
  mine: number
}

export type ArticleDesk = {
  articles: ArticleItem[]
  total: number
  pages: number
  stats: ArticleStats
}

/** Every article as its latest save, with its byline names and author ids. */
const ROWS = sql`
  latest as (
    select distinct on (parent_id) id, parent_id, version_plain_title, version_kicker, version_section, version_slug,
      version__status, version_updated_at, version_last_modified_by_id, version_breaking_news
    from _articles_v where latest and parent_id is not null
    order by parent_id, updated_at desc
  ), arts as (
    select a.id, v.id as vid,
      coalesce(v.version_plain_title, a.plain_title) as title,
      coalesce(v.version_kicker, a.kicker) as kicker,
      coalesce(v.version_section::text, a.section::text) as section,
      coalesce(v.version_slug, a.slug) as slug,
      a._status::text as doc_status,
      v.version__status::text as v_status,
      case when a._status = 'published' then a.published_date end as published_date,
      coalesce(v.version_updated_at, a.updated_at) as edited_at,
      coalesce(v.version_last_modified_by_id, a.last_modified_by_id) as edited_by,
      coalesce(v.version_breaking_news, a.breaking_news, false) as breaking
    from articles a left join latest v on v.parent_id = a.id
  ), staff_authors as (
    select a.id, r.users_id, r."order" as ord from arts a join _articles_v_rels r on r.parent_id = a.vid and r.path = 'version.authors'
    union all
    select a.id, r.users_id, r."order" from arts a join articles_rels r on r.parent_id = a.id and r.path = 'authors' where a.vid is null
  ), write_ins as (
    select a.id, w.name, w._order as ord from arts a join _articles_v_version_write_in_authors w on w._parent_id = a.vid
    union all
    select a.id, w.name, w._order from arts a join articles_write_in_authors w on w._parent_id = a.id where a.vid is null
  ), bylines as (
    select id, string_agg(name, ', ' order by ord) as names, array_agg(users_id) filter (where users_id is not null) as user_ids
    from (
      select s.id, coalesce(nullif(trim(concat_ws(' ', u.first_name, u.last_name)), ''), u.email) as name, s.ord, s.users_id
      from staff_authors s join users u on u.id = s.users_id
      union all
      select id, name, 1000 + ord, null from write_ins where coalesce(trim(name), '') <> ''
    ) b group by id
  ), rows as (
    select arts.*, coalesce(b.names, '') as byline, b.user_ids,
      case when doc_status <> 'published' then 'draft' when v_status = 'draft' then 'changed' else 'published' end as status
    from arts left join bylines b on b.id = arts.id
  )
`

function mineCondition(meId: number): SQL {
  return sql`(${meId} = any(coalesce(r.user_ids, '{}')) or r.edited_by = ${meId})`
}

function filters(query: ArticleQuery, meId: number): SQL {
  const parts: SQL[] = [sql`true`]
  if (query.status !== 'all') parts.push(sql`r.status = ${query.status}`)
  if (query.section !== 'all') parts.push(sql`r.section = ${query.section}`)
  if (query.mine) parts.push(mineCondition(meId))
  const slug = slugFromQuery(query.q)
  if (slug) {
    parts.push(sql`r.slug = ${slug}`)
  } else {
    for (const w of searchWords(query.q)) {
      parts.push(sql`(coalesce(r.title, '') || ' ' || coalesce(r.kicker, '') || ' ' || coalesce(r.slug, '') || ' ' || r.byline) ilike ${`%${w}%`}`)
    }
  }
  return sql.join(parts, sql` and `)
}

type Row = {
  id: number
  title: string | null
  kicker: string | null
  section: string | null
  status: ArticleStatus
  breaking: boolean
  byline: string
  published_date: Date | string | null
  edited_at: Date | string | null
  first_name: string | null
  last_name: string | null
  total: string | number
}

export async function getArticleDesk(payload: Payload, meId: number, query: ArticleQuery): Promise<ArticleDesk> {
  const db = (payload.db as unknown as PostgresAdapter).drizzle
  const now = new Date()
  const semester = semesterOf(now)
  const weekAgo = new Date(now.getTime() - 7 * 86_400_000)
  const order = query.sort === 'published' ? sql`r.published_date desc nulls last, r.id desc` : sql`r.edited_at desc nulls last, r.id desc`

  const [pageResult, statsResult] = await Promise.all([
    db.execute(sql`
      with ${ROWS}
      select r.id, r.title, r.kicker, r.section, r.status, r.breaking, r.byline, r.published_date, r.edited_at,
        u.first_name, u.last_name, count(*) over () as total
      from rows r left join users u on u.id = r.edited_by
      where ${filters(query, meId)}
      order by ${order}
      limit ${ARTICLES_PER_PAGE} offset ${(query.page - 1) * ARTICLES_PER_PAGE}
    `),
    db.execute(sql`
      with ${ROWS}
      select
        count(*) filter (where status <> 'draft') as published,
        count(*) filter (where status <> 'draft' and published_date >= ${weekAgo.toISOString()}::timestamptz) as week,
        count(*) filter (where status = 'draft') as drafts,
        min(edited_at) filter (where status = 'draft') as oldest_draft,
        count(*) filter (where status = 'changed') as changed,
        count(*) filter (where status <> 'draft' and published_date >= ${semester.start.toISOString()}::timestamptz) as semester,
        count(*) filter (where status <> 'draft' and published_date >= ${semester.start.toISOString()}::timestamptz and section = 'news') as sem_news,
        count(*) filter (where status <> 'draft' and published_date >= ${semester.start.toISOString()}::timestamptz and section = 'features') as sem_features,
        count(*) filter (where status <> 'draft' and published_date >= ${semester.start.toISOString()}::timestamptz and section = 'opinion') as sem_opinion,
        count(*) filter (where status <> 'draft' and published_date >= ${semester.start.toISOString()}::timestamptz and section = 'sports') as sem_sports,
        count(*) filter (where ${mineCondition(meId)}) as mine
      from rows r
    `),
  ])

  const rows = pageResult.rows as unknown as Row[]
  const total = rows.length ? Number(rows[0].total) : 0
  const s = statsResult.rows[0] as Record<string, string | number | Date | null>
  const n = (k: string) => Number(s[k] ?? 0)

  return {
    articles: rows.map((r) => ({
      id: Number(r.id),
      title: r.title?.trim() || 'Untitled',
      kicker: r.kicker?.trim() || null,
      section: (r.section as ArticleSection | null) ?? null,
      status: r.status,
      breaking: Boolean(r.breaking),
      byline: r.byline,
      publishedText: r.published_date ? dayText(new Date(r.published_date), now) : '',
      editedText: r.edited_at ? editedText(new Date(r.edited_at), now) : '',
      editedBy: r.first_name || r.last_name ? shortName(r.first_name, r.last_name) : null,
    })),
    total,
    pages: Math.max(1, Math.ceil(total / ARTICLES_PER_PAGE)),
    stats: {
      published: n('published'),
      publishedWeek: n('week'),
      drafts: n('drafts'),
      oldestDraftText: s.oldest_draft ? dayText(new Date(s.oldest_draft), now) : '',
      changed: n('changed'),
      semester: n('semester'),
      semesterSince: dayFmt.format(semester.start),
      semesterBySection: { news: n('sem_news'), features: n('sem_features'), opinion: n('sem_opinion'), sports: n('sem_sports') },
      mine: n('mine'),
    },
  }
}

const TZ = 'America/New_York'
const dayFmt = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: TZ })
const dayYearFmt = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: TZ })
const timeFmt = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: TZ })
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

/** The time for a save today ("3:14 PM"), the day otherwise. */
function editedText(d: Date, now: Date): string {
  if (Number.isNaN(d.getTime())) return ''
  return ymdFmt.format(d) === ymdFmt.format(now) ? timeFmt.format(d) : dayText(d, now)
}
