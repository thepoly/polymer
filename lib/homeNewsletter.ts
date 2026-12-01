import { NO_PITCH_POSITIONS, pitchPositionsOf, type PitchPositions } from '@/lib/pitchPhoto'

/*
 * The homepage newsletter box's own photo, picked in the Homepage Layout
 * editor and placed per screen (phone, tablet, computer) like the Features
 * and Opinion pitch photos. Stored in the homepage layout's `sectionLayouts`
 * JSON under `newsletter` (so no migration), beside the News pins:
 *
 *   sectionLayouts.newsletter = { photo: <media id> | null, positions: PitchPositions }
 *
 * With no photo picked, the box shows the Get involved page's photo at that
 * page's positions (lib/homeTopData.ts).
 *
 * Shared by the editor and the page, so it must stay free of server-only imports.
 */

export type HomeNewsletterSetting = { photo: number | null; positions: PitchPositions }

export const NO_HOME_NEWSLETTER: HomeNewsletterSetting = { photo: null, positions: { ...NO_PITCH_POSITIONS } }

/** Reads the setting out of the layout's `sectionLayouts` value; anything malformed reads as "none picked" */
export function readHomeNewsletter(sectionLayouts: unknown): HomeNewsletterSetting {
  const raw =
    sectionLayouts && typeof sectionLayouts === 'object'
      ? (sectionLayouts as Record<string, unknown>).newsletter
      : null
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { ...NO_HOME_NEWSLETTER, positions: { ...NO_PITCH_POSITIONS } }
  const { photo, positions } = raw as { photo?: unknown; positions?: unknown }
  return {
    photo: typeof photo === 'number' && Number.isInteger(photo) && photo > 0 ? photo : null,
    positions: pitchPositionsOf(positions),
  }
}
