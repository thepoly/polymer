import configPromise from '@payload-config'
import Image from 'next/image'
import { headers } from 'next/headers'
import { getPayload } from 'payload'
import React from 'react'
import { VersionSplash } from '@/components/Dashboard/VersionSplash'
import { COPY_FEED_REFRESH_MS, getCopyBoard } from '@/lib/copySheet'
import { newsroomGreeting } from '@/lib/newsroomGreeting'
import { APP_VERSION, getReleaseNotes, getVersionName } from '@/lib/version'
import type { User } from '@/payload-types'
import { CopyFeed } from './CopyFeed'
import { Greeting } from './Greeting'

/**
 * The newsroom landing page (Payload's dashboard view): a live feed of the
 * copy desk's Google Sheet (Anthony, 2026-12-02: it replaces everything the
 * page showed before). The first copy is rendered here; CopyFeed then polls
 * /api/newsroom/copy-feed. Above it, an inspirational saying in one of many
 * languages, picked at random from lib/newsroomGreeting.ts (click it for
 * English). The release-notes splash still opens here once per
 * release.
 */
export async function Today() {
  const payload = await getPayload({ config: configPromise })
  const [{ user }, board] = await Promise.all([payload.auth({ headers: await headers() }), getCopyBoard()])

  // Anyone who has not acknowledged the running version gets the splash.
  const acknowledged = (user as (User & { latestVersion?: string | null }) | null)?.latestVersion || '0.0.0'
  const showSplash = Boolean(user) && acknowledged !== APP_VERSION
  const { saying, name } = newsroomGreeting((user as User | null)?.firstName)

  return (
    <div className="nr-today">
      <VersionSplash shouldShow={showSplash} version={APP_VERSION} versionName={getVersionName()} releaseNotes={getReleaseNotes()} />
      <div className="nr-today__top">
        {/* The masthead wordmark, as in the site header and on the login card */}
        <a href="/" target="_blank" rel="noopener noreferrer" className="nr-today__logo" title="Open the site">
          <Image src="/logo-light.svg" alt="The Polytechnic" width={1337} height={213} priority unoptimized />
        </a>
        <Greeting saying={saying} name={name} />
      </div>
      <CopyFeed initialBoard={board} refreshMs={COPY_FEED_REFRESH_MS} />
    </div>
  )
}

export default Today
