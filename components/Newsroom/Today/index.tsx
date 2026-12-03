import configPromise from '@payload-config'
import Image from 'next/image'
import { headers } from 'next/headers'
import { getPayload } from 'payload'
import type { AdminViewServerProps, SanitizedPermissions } from 'payload'
import type { groupNavItems } from '@payloadcms/ui/shared'
import React from 'react'
import { VersionSplash } from '@/components/Dashboard/VersionSplash'
import type { CopyPerson } from '@/lib/copyMine'
import { COPY_FEED_REFRESH_MS, getCopyBoard } from '@/lib/copySheet'
import { getCurrentEdition } from '@/lib/getCurrentEdition'
import { warmReaderStats } from '@/lib/readerStats'
import { newsroomGreeting } from '@/lib/newsroomGreeting'
import { APP_VERSION, getReleaseNotes, getVersionName } from '@/lib/version'
import type { User } from '@/payload-types'
import { SearchButton } from '../Search/SearchButton'
import { CopyFeed } from './CopyFeed'
import { Greeting } from './Greeting'
import { ReaderStats } from './ReaderStats'
import { getShortcuts } from './getShortcuts'
import { Shortcuts } from './Shortcuts'

/** What Payload's dashboard view hands its Component (see @payloadcms/next DashboardView). */
type Props = Partial<AdminViewServerProps> & {
  navGroups?: ReturnType<typeof groupNavItems>
  permissions?: SanitizedPermissions
}

/**
 * The newsroom landing page (Payload's dashboard view): a live feed of the
 * copy desk's Google Sheet (Anthony, 2026-12-02: it replaces everything the
 * page showed before). The first copy is rendered here; CopyFeed then polls
 * /api/newsroom/copy-feed. Above it, an inspirational saying in one of many
 * languages, picked at random from lib/newsroomGreeting.ts (click it for
 * English). Between them and the feed, a fixed strip of shortcuts
 * (lib/newsroomShortcuts.ts). The release-notes splash still opens here once
 * per release.
 *
 * The wordmark's row has a newspaper's two "ears": today's date and the
 * edition on the left, the search box (the ⌘K palette) on the right.
 * The copy feed marks the stories the person is on (lib/copyMine.ts).
 * At the bottom, readership from PostHog (lib/readerStats.ts), fetched by
 * the browser after the page renders; the fetch is started here so it's
 * usually ready by then.
 */
export async function Today({ navGroups, permissions }: Props) {
  warmReaderStats()
  const payload = await getPayload({ config: configPromise })
  const [{ user }, board, edition] = await Promise.all([payload.auth({ headers: await headers() }), getCopyBoard(), getCurrentEdition().catch(() => null)])
  const shortcuts = getShortcuts({ navGroups, permissions })

  // Anyone who has not acknowledged the running version gets the splash.
  const acknowledged = (user as (User & { latestVersion?: string | null }) | null)?.latestVersion || '0.0.0'
  const showSplash = Boolean(user) && acknowledged !== APP_VERSION
  const { saying, name } = newsroomGreeting((user as User | null)?.firstName)
  const me = copyPerson(user as User | null)

  return (
    <div className="nr-today">
      <VersionSplash shouldShow={showSplash} version={APP_VERSION} versionName={getVersionName()} releaseNotes={getReleaseNotes()} />
      <div className="nr-today__top">
        {/* The Newsroom wordmark, as on the login card */}
        <div className="nr-today__masthead">
          <p className="nr-today__ear nr-today__ear--left">
            <span className="nr-today__date">{dateFmt.format(new Date())}</span>
            {edition && (
              <span className="nr-today__edition">
                Vol. {edition.volumeRoman}, No. {edition.issue}
              </span>
            )}
          </p>
          <a href="/" target="_blank" rel="noopener noreferrer" className="nr-today__logo" title="Open the site">
            <Image src="/newsroom-logo.svg" alt="The Newsroom" width={1215} height={213} priority unoptimized />
          </a>
          <div className="nr-today__ear nr-today__ear--right">
            <SearchButton variant="field" />
          </div>
        </div>
        <Greeting saying={saying} name={name} />
      </div>
      <Shortcuts shortcuts={shortcuts} />
      <CopyFeed initialBoard={board} refreshMs={COPY_FEED_REFRESH_MS} me={me} />
      <ReaderStats />
    </div>
  )
}

const dateFmt = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'America/New_York' })

const SECTIONS = new Set(['news', 'features', 'opinion', 'sports'])

/** Who the copy feed's "Yours" looks for: the person's name, and their section if they're a section editor. */
function copyPerson(user: User | null): CopyPerson | null {
  if (!user?.firstName) return null
  const section = user.roles?.includes('editor') && user.section && SECTIONS.has(user.section) ? (user.section as CopyPerson['editsSection']) : null
  return { firstName: user.firstName, lastName: user.lastName, editsSection: section }
}

export default Today
