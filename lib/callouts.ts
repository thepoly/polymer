/**
 * What a reader can send in, and the callouts that ask for it.
 *
 * A callout is a thin strip Newsroom's layouts put above or below a story. A
 * layout says `callouts: [{ kind, at, below }]`, where `at` is the story's place.
 */
export const SUBMISSION_KINDS = {
  tip: 'Tip',
  letter: 'Letter to the Editor',
  opinion: 'Opinion Piece',
  event: 'Event',
} as const;
export type SubmissionKind = keyof typeof SUBMISSION_KINDS;
export const isSubmissionKind = (v: unknown): v is SubmissionKind => typeof v === 'string' && Object.hasOwn(SUBMISSION_KINDS, v);

export const CALLOUTS = {
  tip: { title: 'Got a tip?', text: 'Tell us confidentially' },
  letter: { title: 'Write a letter to the editor', text: 'Submit your own opinion here' },
  event: { title: 'Tell us about', text: 'things happening on campus' },
} as const;
export type CalloutKind = keyof typeof CALLOUTS;

export type PlacedCallout = { kind: CalloutKind; at: string; below?: boolean };

/** A layout's callouts, whatever was saved there. */
export const calloutsOf = (layout: unknown): PlacedCallout[] => {
  const list = layout && typeof layout === 'object' ? (layout as { callouts?: unknown }).callouts : null;
  return Array.isArray(list)
    ? list.filter((c): c is PlacedCallout => Boolean(c) && typeof c.at === 'string' && typeof c.kind === 'string' && Object.hasOwn(CALLOUTS, c.kind))
    : [];
};

/** A callout's address: the form, set to its kind. While arranging, its place goes with it. */
export const calloutHref = (kind: CalloutKind, place?: string | null) => `/submit?type=${kind}${place ? `#callout:${place}~${kind}` : ''}`;

type Holder = { slot?: string; callouts?: StoryCallouts };
export type StoryCallouts = { above?: CalloutKind; below?: CalloutKind; place: string | null };

/** Gives a story the callouts that stand by its place. */
export function withCallouts<T extends Holder | null | undefined>(story: T, key: string, callouts: PlacedCallout[], editing = false): T {
  if (!story || callouts.length === 0) return story;
  const above = callouts.find((c) => c.at === key && !c.below)?.kind;
  const below = callouts.find((c) => c.at === key && c.below)?.kind;
  return above || below ? { ...story, callouts: { above, below, place: editing ? key : null } } : story;
}
