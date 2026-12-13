import type { Article } from '@/components/FrontPage/types';
import { withCallouts, type PlacedCallout } from '@/lib/callouts';

/**
 * Where a story sits on a page whose layout is being arranged.
 *
 * Newsroom arranges the homepage and section pages on the pages themselves:
 * /preview/layout/… draws the real components, and each story there carries
 * its place in its link (see getArticleUrl). Readers' pages never have one.
 */
export const slotName = (key: string, id: number | string | null, pinned: boolean) =>
  `${key}~${id ?? ''}~${pinned ? 1 : 0}`;

export const inSlot = <T extends Article | null | undefined>(article: T, key: string, pinned: boolean): T =>
  article ? { ...article, slot: slotName(key, article.id, pinned) } : article;

/** Stands where a story could go and none does */
export const emptySlot = (key: string, section = 'news'): Article => ({
  id: `empty-${key}`,
  slot: slotName(key, null, false),
  slug: '',
  title: ' ',
  excerpt: '',
  author: null,
  date: null,
  image: null,
  imageFull: null,
  section,
  kicker: null,
});

/**
 * A column's stories: the pinned ones, then the newest until it's full. Holes
 * between pinned stories close up, unless the layout says each keeps its place.
 */
export function fillColumn(
  key: string,
  pinned: (Article | null)[],
  count: number,
  next: () => Article | null,
  { keepPlaces = false, editing = false, callouts = [] }: { keepPlaces?: boolean; editing?: boolean; callouts?: PlacedCallout[] } = {},
): Article[] {
  const held = keepPlaces ? pinned : pinned.filter((a) => a !== null);
  const result: Article[] = [];
  for (let i = 0; i < Math.max(count, held.length); i++) {
    const own = held[i] ?? null;
    const article = own ?? next();
    if (article) result.push(withCallouts(editing ? inSlot(article, `${key}-${i}`, own !== null) : article, `${key}-${i}`, callouts, editing));
    else if (editing) result.push(emptySlot(`${key}-${i}`));
  }
  return result;
}
