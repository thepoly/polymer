export const revalidate = 60;
import type { Metadata } from "next";
import Header from "@/components/Header";
import ArticleScrollBar from "@/components/ArticleScrollBar";
import Footer from "@/components/Footer";
import HomeTop from "@/components/FrontPage/top/HomeTop";
import HomeSections from "@/components/FrontPage/HomeSections";
import { readHomeNewsPins } from "@/lib/homeNews";
import { HOME_TOP_DEFAULT_LAYOUT, isHomeTopLayout, type HomeTopLayout } from "@/lib/homeTop";
// TEMP (remove before merging #182), with `devLayout` below
import TempLayoutPicker from "@/components/FrontPage/top/TempLayoutPicker";
import { loadHomeTop } from "@/lib/homeTopData";
import { readHomeNewsletter } from "@/lib/homeNewsletter";
import { type LiveArticleStripEntry } from "@/components/LiveStrip";
import { formatRelativeTime } from "@/components/LiveArticle/relativeTime";
import { getPayload } from "payload";
import config from "@/payload.config";
import { getSeo } from "@/lib/getSeo";

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getSeo()

  return {
    description: seo.siteIdentity.defaultDescription,
    alternates: { canonical: '/' },
    openGraph: {
      title: seo.siteIdentity.siteName,
      description: seo.siteIdentity.defaultDescription,
      type: 'website',
      url: '/',
    },
  }
}

type LayoutArticleRelation = number | { id: number } | null | undefined;

type SectionLayoutConfig = {
  skeleton: string;
  pinnedArticles: number[];
};

/** The parts of the Homepage Layout document the homepage still reads */
type HomepageLayout = {
  skeleton?: string | null;
  grid?: unknown;
  sectionLayouts?: Record<string, SectionLayoutConfig> | null;
  mainArticle?: LayoutArticleRelation;
  // `liveArticles` is provided by the parallel-agent-authored `live-articles`
  // collection + layout field. We type it defensively here since its schema
  // is not yet merged into this worktree's generated payload-types.
  liveArticles?: Array<
    | string
    | number
    | {
        id: string | number;
        slug?: string | null;
        section?: string | null;
        publishedDate?: string | null;
        updatedAt?: string | null;
        updates?: Array<{ timestamp?: string | null }> | null;
      }
  > | null;
};

const getRelationId = (value: LayoutArticleRelation) =>
  typeof value === "number" ? value : value && typeof value.id === "number" ? value.id : null;

/**
 * The lead editors pinned in the Homepage Layout editor: Gemini keeps it in
 * its grid, Aries and the older layouts in `mainArticle`. The new top uses it
 * as Layout I's lead until the editor gets its own picker (lib/homeTop.ts).
 */
const getPinnedLeadId = (layout: HomepageLayout | undefined): number | null => {
  if (!layout) return null;
  const grid = layout.grid;
  if (layout.skeleton === "gemini" && grid && typeof grid === "object" && !Array.isArray(grid) && "lead" in grid) {
    const lead = (grid as { lead?: unknown }).lead;
    if (typeof lead === "number") return lead;
  }
  return getRelationId(layout.mainArticle);
};

/**
 * TEMP (remove before merging #182): on a dev server, `/?top=ii` (iii, iv)
 * shows another layout and the corner picker appears. Production builds never
 * read the query, so `/` stays a cached page there.
 */
async function devLayout(searchParams: Promise<{ top?: string | string[] }>): Promise<HomeTopLayout | null> {
  if (process.env.NODE_ENV === "production") return null;
  const { top } = await searchParams;
  return isHomeTopLayout(top) ? top : HOME_TOP_DEFAULT_LAYOUT;
}

export default async function Home({ searchParams }: { searchParams: Promise<{ top?: string | string[] }> }) {
  const pickedLayout = await devLayout(searchParams);
  const payload = await getPayload({ config });
  const seo = await getSeo();

  const layoutResponse = await payload.find({
    collection: 'layout',
    limit: 1,
    // depth: 1 so the `liveArticles` hasMany relation comes back populated
    // from the parallel-agent-authored `live-articles` collection.
    depth: 1,
    select: {
      skeleton: true,
      grid: true,
      sectionLayouts: true,
      mainArticle: true,
      // liveArticles is not yet in this worktree's generated Payload types
      // (the backend agent is adding it in parallel). Cast to satisfy TS.
      ...({ liveArticles: true } as Record<string, true>),
    },
  });

  const layout = layoutResponse.docs[0] as HomepageLayout | undefined;


  // Defensive mapping: the `liveArticles` relationship may not yet exist in
  // this worktree's schema; only populated object entries contribute.
  type LiveMediaSize = { url?: string | null };
  type LiveMedia = {
    url?: string | null;
    sizes?: {
      card?: LiveMediaSize | null;
      gallery?: LiveMediaSize | null;
    } | null;
  };
  type LiveArticleRelationEntry =
    | string
    | number
    | {
        id: string | number;
        slug?: string | null;
        section?: string | null;
        publishedDate?: string | null;
        updatedAt?: string | null;
        updates?: Array<{ timestamp?: string | null }> | null;
        hero?: number | string | LiveMedia | null;
      };
  const rawLiveArticles = (layout?.liveArticles ?? []) as LiveArticleRelationEntry[];
  const liveStripEntries: LiveArticleStripEntry[] = rawLiveArticles
    .filter(
      (
        entry,
      ): entry is {
        id: string | number;
        slug: string;
        section: string;
        publishedDate?: string | null;
        updatedAt?: string | null;
        updates?: Array<{ timestamp?: string | null }> | null;
        hero?: number | string | LiveMedia | null;
      } =>
        typeof entry === "object" &&
        entry !== null &&
        typeof entry.slug === "string" &&
        typeof entry.section === "string",
    )
    .map((entry) => {
      const timestamps = (entry.updates ?? [])
        .map((u) => (u?.timestamp ? new Date(u.timestamp).getTime() : NaN))
        .filter((t) => !Number.isNaN(t));
      const lastUpdateMs = timestamps.length > 0 ? Math.max(...timestamps) : NaN;
      const fallbackMs = entry.publishedDate
        ? new Date(entry.publishedDate).getTime()
        : entry.updatedAt
          ? new Date(entry.updatedAt).getTime()
          : NaN;
      const latestMs = Number.isNaN(lastUpdateMs) ? fallbackMs : lastUpdateMs;
      const lastUpdatedLabel = Number.isNaN(latestMs)
        ? undefined
        : formatRelativeTime(new Date(latestMs));
      const hero =
        entry.hero && typeof entry.hero === "object"
          ? (entry.hero as LiveMedia)
          : null;
      const imageUrl =
        hero?.sizes?.card?.url || hero?.url || undefined;
      return {
        id: String(entry.id),
        slug: entry.slug,
        section: entry.section,
        lastUpdatedLabel,
        imageUrl: imageUrl ?? undefined,
      };
    });


  // The top (Layout I; rules in lib/homeTop.ts), then the section blocks,
  // which skip every story the top shows
  const top = await loadHomeTop(payload, pickedLayout ?? HOME_TOP_DEFAULT_LAYOUT, {
    leadId: getPinnedLeadId(layout),
    newsletter: readHomeNewsletter(layout?.sectionLayouts),
  });
  const homeNewsPins = readHomeNewsPins(layout?.sectionLayouts);

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://poly.rpi.edu';

  const websiteJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: seo.siteIdentity.siteName,
    url: siteUrl,
  };

  const organizationJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: seo.siteIdentity.siteName,
    url: siteUrl,
    description: seo.siteIdentity.organizationDescription,
    foundingDate: '1885',
  };

  return (
    <main className="min-h-screen bg-bg-main transition-colors duration-300">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd).replace(/</g, '\u003c') }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd).replace(/</g, '\u003c') }} />
      <ArticleScrollBar />
      {/* Phones and tablets: no header padding under the date bar. The top
          sets the space: 14px on phones, half the bar's height (pt-3.5), and
          28px on tablets (md:pt-7), the bar's full height */}
      <Header liveEntries={liveStripEntries} flushMobileBottom />
      <div className="w-full bg-bg-main text-text-main transition-colors duration-300">
        <div className="mx-auto max-w-[1280px] px-4 md:px-6 md:pb-2 xl:px-[30px]">
          <HomeTop content={top} />
          <HomeSections payload={payload} above={top.above} newsPins={homeNewsPins} />
        </div>
      </div>
      <Footer />
      {pickedLayout && <TempLayoutPicker current={pickedLayout} />}
    </main>
  );
}
