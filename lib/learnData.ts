import { headers } from 'next/headers'
import { getPayload } from 'payload'
import configPromise from '@/payload.config'
import type { LearnSuggestionRow } from './learnBlocks'

export type LearnUser = { name: string; canReview: boolean }

// The signed-in staff member, if any. Only the `eic` role can approve edits.
export async function getLearnUser(): Promise<LearnUser | null> {
  const payload = await getPayload({ config: configPromise })
  const { user } = await payload.auth({ headers: await headers() })
  if (!user) return null
  const staff = user as { firstName?: string | null; lastName?: string | null; roles?: string[] | null }
  return {
    name: [staff.firstName, staff.lastName].filter(Boolean).join(' ').trim() || 'Staff',
    canReview: Boolean(staff.roles?.includes('eic')),
  }
}

// Every suggestion made on a page, oldest first.
export async function getSuggestions(page: string): Promise<LearnSuggestionRow[]> {
  try {
    const payload = await getPayload({ config: configPromise })
    const result = await payload.find({
      collection: 'learn-suggestions',
      where: { page: { equals: page } },
      sort: 'createdAt',
      limit: 2000,
      depth: 0,
      pagination: false,
    })
    return result.docs.map((doc) => ({
      id: doc.id,
      block: doc.block,
      baseHash: doc.baseHash,
      html: doc.html,
      status: doc.status,
      authorName: doc.authorName,
      reviewedAt: doc.reviewedAt,
      reviewedByName: doc.reviewedByName,
      createdAt: doc.createdAt,
    }))
  } catch (error) {
    // The handbook should still read if the suggestions table is unavailable.
    console.error('[learn] Failed to load suggestions:', error)
    return []
  }
}
