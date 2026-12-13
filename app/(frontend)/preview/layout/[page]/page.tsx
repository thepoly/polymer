import { inflateRawSync } from 'node:zlib';
import { headers } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import { getPayload } from 'payload';
import type { Metadata } from 'next';
import config from '@/payload.config';
import HomePage, { type HomepageDraft } from '@/components/Pages/HomePage';
import SectionRoutePage from '@/components/Pages/SectionPage';
import LayoutStage from '@/components/LayoutStage';

/**
 * The homepage or a section page with a layout nobody has published, for
 * arranging it in Newsroom. The layout travels in the address (JSON, deflated,
 * base64url), so nothing is saved by looking, and only the people who may
 * change layouts can open it.
 */
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Layout',
  robots: { index: false, follow: false },
};

const PAGES = ['home', 'opinion', 'features', 'sports'];
const MOST = 200_000;

type Args = {
  params: Promise<{ page: string }>;
  searchParams: Promise<{ draft?: string | string[] }>;
};

const read = (text: string): Record<string, unknown> | null => {
  try {
    const value = JSON.parse(inflateRawSync(Buffer.from(text, 'base64url'), { maxOutputLength: MOST }).toString('utf8'));
    return value && typeof value === 'object' && !Array.isArray(value) ? value : null;
  } catch {
    return null;
  }
};

export default async function LayoutPreviewPage({ params, searchParams }: Args) {
  const [{ page }, { draft: text }] = await Promise.all([params, searchParams]);
  if (!PAGES.includes(page)) notFound();

  const payload = await getPayload({ config });
  const { user } = await payload.auth({ headers: await headers() });
  if (!user) redirect('/newsroom/login');
  const roles = (user as { roles?: string[] | null }).roles ?? [];
  if (!roles.some((role) => ['admin', 'eic', 'editor'].includes(role))) notFound();

  const draft = typeof text === 'string' ? read(text) : null;
  if (!draft) notFound();

  return (
    <>
      <LayoutStage />
      {page === 'home' ? (
        await HomePage({ draft: draft as HomepageDraft })
      ) : (
        await SectionRoutePage({ section: page, draft })
      )}
    </>
  );
}
