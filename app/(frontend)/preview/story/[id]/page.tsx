import { cookies, headers } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import { getPayload } from 'payload';
import type { Metadata } from 'next';
import config from '@/payload.config';
import { extractTextFromLexical, renderLexicalHeadline } from '@/utils/formatArticle';
import { getArticleLayout, ArticleLayouts } from '@/components/Article/Layouts';
import ArticleScrollBar from '@/components/ArticleScrollBar';
import StoryStage from '@/components/StoryStage';
import { toPublicArticle, toPublicArticleUser } from '@/lib/publicArticle';
import type { Article, User } from '@/payload-types';

/**
 * A story in Newsroom, drawn as its page here will be, whether or not it has
 * ever been sent to the website. Newsroom is asked for it as the person
 * looking, so it decides who may see it; nothing is saved by looking.
 */
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Preview',
  robots: { index: false, follow: false },
};

type Args = { params: Promise<{ id: string }> };
type Story = { article: Record<string, unknown>; website: number | null };

const newsroom = process.env.TYPESET_URL || 'http://127.0.0.1:3010';

/** Puts the person in the place of each photographer that is only a number. */
const credited = (node: unknown, people: Map<number, unknown>): unknown => {
  if (Array.isArray(node)) return node.map((n) => credited(n, people));
  if (!node || typeof node !== 'object') return node;
  return Object.fromEntries(
    Object.entries(node).map(([key, value]) => [
      key,
      key === 'drawn' ? value : key === 'photographer' && typeof value === 'number' ? (people.get(value) ?? null) : credited(value, people),
    ]),
  );
};

const photographers = (node: unknown, found = new Set<number>()): Set<number> => {
  if (Array.isArray(node)) node.forEach((n) => photographers(n, found));
  else if (node && typeof node === 'object') {
    for (const [key, value] of Object.entries(node)) {
      if (key === 'photographer' && typeof value === 'number') found.add(value);
      else if (key !== 'drawn') photographers(value, found);
    }
  }
  return found;
};

export default async function StoryPreviewPage({ params }: Args) {
  const { id } = await params;
  if (!/^[a-z0-9]{12}$/.test(id)) notFound();

  const payload = await getPayload({ config });
  const { user } = await payload.auth({ headers: await headers() });
  if (!user) redirect('/admin/login');

  const answer = await fetch(`${newsroom}/typeset/api/secure/projects/${id}/preview`, {
    headers: { cookie: (await cookies()).toString() },
    cache: 'no-store',
    signal: AbortSignal.timeout(20_000),
  });
  if (answer.status === 404) notFound();
  if (!answer.ok) throw new Error(`Newsroom answered ${answer.status}`);
  const { article: story, website } = (await answer.json()) as Story;

  // What is only ever set on the website (its date, a photo feature) comes from there.
  const there = website
    ? await payload.findByID({ collection: 'articles', id: website, depth: 0, draft: true, overrideAccess: false, user }).catch(() => null)
    : null;

  const authorIds = (story.authors as number[]) ?? [];
  const ids = [...new Set([...authorIds, ...photographers(story)])];
  const found = ids.length
    ? await payload.find({ collection: 'users', where: { id: { in: ids } }, limit: ids.length, depth: 1 })
    : { docs: [] };
  const users = new Map(found.docs.map((u) => [u.id, u as User]));
  const people = new Map([...users].map(([key, u]) => [key, toPublicArticleUser(u)]));

  const now = new Date().toISOString();
  const article = toPublicArticle({
    id: 0,
    createdAt: now,
    updatedAt: now,
    publishedDate: now,
    ...Object.fromEntries(Object.entries(there ?? {}).filter(([, value]) => value != null)),
    ...(credited(story, people) as object),
    authors: authorIds.flatMap((a) => users.get(a) ?? []),
  } as unknown as Article);

  const layoutType = getArticleLayout(article);
  const LayoutComponent = ArticleLayouts[layoutType];

  return (
    <>
      <StoryStage />
      <ArticleScrollBar
        title={extractTextFromLexical(article.title)}
        richTitle={renderLexicalHeadline(article.title)}
        section={article.section}
        hideUntilScroll={layoutType === 'photofeature'}
      />
      <LayoutComponent article={article} content={article.content} />
    </>
  );
}
