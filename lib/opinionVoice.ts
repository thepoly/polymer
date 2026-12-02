/**
 * Voice pieces: opinion pieces in one writer's (or the editorial board's)
 * voice. The homepage top's text-only story cards show them with a red
 * opening quote mark and an italic headline, at every width
 * (components/FrontPage/top/TopStory.tsx, TextStory; docs/homepage.md).
 *
 * Not roundups, profiles or lists, where a quote mark says nothing: Top Hat,
 * candidate profiles, the Poly's recommendations, Derby, Other, More. The
 * types are the Articles collection's `opinionType` values.
 */
const VOICE_TYPES: ReadonlySet<string> = new Set([
  'opinion',
  'column',
  'staff-editorial',
  'editorial-notebook',
  'editors-notebook',
  'letter-to-the-editor',
  'endorsement',
])

export function isVoicePiece(article: { section?: string | null; opinionType?: string | null }): boolean {
  return article.section === 'opinion' && VOICE_TYPES.has(article.opinionType ?? '')
}
