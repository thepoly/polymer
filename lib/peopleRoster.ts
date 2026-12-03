import { sql, type PostgresAdapter } from '@payloadcms/db-postgres'
import type { Payload } from 'payload'
import { roleLabel } from '@/components/Newsroom/roles'
import type { Media, User } from '@/payload-types'
import { currentTitles, initials, profileGaps, roleRank, type Position } from './people'

/** One row of the People page. Dates are ISO strings (sortable) plus display text made here, so server and browser agree. */
export type Person = {
  id: number
  name: string
  email: string
  initials: string
  headshot: string | null
  roles: string[]
  section: string | null
  role: string
  rank: number
  retired: boolean
  titles: string[]
  /** What the public staff profile is missing; empty for retired staff. */
  gaps: string[]
  stories: number
  lastStory: string | null
  lastStoryText: string
  photos: number
  lastEdit: string | null
  lastEditText: string
  /** Set while too many failed sign-ins keep the account locked. */
  lockedUntilText: string | null
}

type StatsRow = {
  id: number
  lock_until: Date | string | null
  has_bio: boolean
  stories: number
  last_story: Date | string | null
  photos: number
  last_edit: Date | string | null
}

/**
 * Per person: published stories they're a byline on (and the latest one's
 * date), photos credited to them, their latest save of an article, live blog
 * or the homepage layout, whether their bio has any text, and the sign-in
 * lock. One query; the version tables are scanned once each.
 */
const STATS = sql`
  with stories as (
    select r.users_id as id, count(distinct a.id)::int as n, max(a.published_date) as last
    from articles_rels r join articles a on a.id = r.parent_id
    where r.path = 'authors' and r.users_id is not null and a._status = 'published'
    group by r.users_id
  ), photos as (
    select photographer_id as id, count(*)::int as n from media where photographer_id is not null group by 1
  ), edits as (
    select id, max(at) as last from (
      select version_last_modified_by_id as id, max(updated_at) as at from _articles_v where version_last_modified_by_id is not null group by 1
      union all
      select version_last_modified_by_id, max(updated_at) from _live_articles_v where version_last_modified_by_id is not null group by 1
      union all
      select version_last_modified_by_id, max(updated_at) from _layout_v where version_last_modified_by_id is not null group by 1
    ) e group by id
  )
  select u.id, u.lock_until,
    coalesce(jsonb_path_exists(u.bio, 'strict $.**.text ? (@ != "")'), false) as has_bio,
    coalesce(s.n, 0) as stories, s.last as last_story, coalesce(p.n, 0) as photos, e.last as last_edit
  from users u
  left join stories s on s.id = u.id
  left join photos p on p.id = u.id
  left join edits e on e.id = u.id
`

/** Everyone on staff, past and present, for an admin or editor in chief. Callers check the role first. */
export async function getPeopleRoster(payload: Payload, user: User): Promise<Person[]> {
  const db = payload.db as unknown as PostgresAdapter
  const [users, stats] = await Promise.all([
    payload.find({
      collection: 'users',
      user,
      overrideAccess: false,
      limit: 0,
      pagination: false,
      depth: 1,
      select: {
        firstName: true,
        lastName: true,
        email: true,
        roles: true,
        section: true,
        retired: true,
        headshot: true,
        oneLiner: true,
        major: true,
        positions: true,
      },
      populate: {
        media: { filename: true, url: true, sizes: { card: { filename: true, url: true } } },
        'job-titles': { title: true },
      },
    }),
    db.drizzle.execute(STATS),
  ])

  const byId = new Map<number, StatsRow>()
  for (const row of stats.rows as unknown as StatsRow[]) byId.set(Number(row.id), row)

  const now = new Date()
  return users.docs.map((u) => {
    const s = byId.get(Number(u.id))
    const headshot = typeof u.headshot === 'object' && u.headshot ? headshotUrl(u.headshot) : null
    const positions: Position[] = (u.positions ?? []).map((p) => ({
      title: typeof p.jobTitle === 'object' && p.jobTitle ? p.jobTitle.title : null,
      startDate: p.startDate ?? null,
      endDate: p.endDate ?? null,
    }))
    const titles = currentTitles(positions, now)
    const retired = Boolean(u.retired)
    const lastStory = iso(s?.last_story)
    const lastEdit = iso(s?.last_edit)
    const lockUntil = iso(s?.lock_until)
    return {
      id: Number(u.id),
      name: `${u.firstName ?? ''} ${u.lastName ?? ''}`.trim() || u.email,
      email: u.email,
      initials: initials(u.firstName, u.lastName, u.email),
      headshot,
      roles: u.roles ?? [],
      section: u.section ?? null,
      role: roleLabel(u),
      rank: roleRank(u.roles, u.section),
      retired,
      titles,
      gaps: retired
        ? []
        : profileGaps({
            hasPhoto: Boolean(headshot),
            hasTitle: titles.length > 0,
            hasOneLiner: Boolean(u.oneLiner?.trim()),
            hasMajor: Boolean(u.major?.trim()),
            hasBio: Boolean(s?.has_bio),
          }),
      stories: s?.stories ?? 0,
      lastStory,
      lastStoryText: dayText(lastStory, now),
      photos: s?.photos ?? 0,
      lastEdit,
      lastEditText: dayText(lastEdit, now),
      lockedUntilText: lockUntil && new Date(lockUntil) > now ? timeFmt.format(new Date(lockUntil)) : null,
    }
  })
}

function headshotUrl(m: Media): string | null {
  return m.sizes?.card?.url || m.url || null
}

function iso(v: Date | string | null | undefined): string | null {
  if (!v) return null
  const d = v instanceof Date ? v : new Date(v)
  return Number.isNaN(d.getTime()) ? null : d.toISOString()
}

const TZ = 'America/New_York'
const dayFmt = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: TZ })
const dayYearFmt = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: TZ })
const timeFmt = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: TZ })
const yearFmt = new Intl.DateTimeFormat('en-US', { year: 'numeric', timeZone: TZ })
const ymdFmt = new Intl.DateTimeFormat('en-CA', { timeZone: TZ })

/** "Today", "Yesterday", "Nov 25", or "Mar 4, 2024" for another year (New York days). */
function dayText(isoDate: string | null, now: Date): string {
  if (!isoDate) return ''
  const d = new Date(isoDate)
  const day = ymdFmt.format(d)
  if (day === ymdFmt.format(now)) return 'Today'
  if (day === ymdFmt.format(new Date(now.getTime() - 86_400_000))) return 'Yesterday'
  return yearFmt.format(d) === yearFmt.format(now) ? dayFmt.format(d) : dayYearFmt.format(d)
}
