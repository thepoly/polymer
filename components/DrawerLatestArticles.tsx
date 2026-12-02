'use client';

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type MouseEvent, type ReactNode } from 'react';
import Link from 'next/link';
import { extractTextFromLexical, renderLexicalHeadline } from '@/utils/formatArticle';
import { getArticleUrl } from '@/utils/getArticleUrl';
import { formatRelativeTime } from '@/components/LiveArticle/relativeTime';
import { troyDay, TROY_TIME_ZONE } from '@/lib/troyTime';

/** Phones and tablets; computers don't use the drawer's list */
const DRAWER_QUERY = '(max-width: 1023px)';
/**
 * The most stories the list holds. The drawer shows as many as fit without
 * scrolling (dropped from the end), so tall screens get more and short or
 * landscape ones fewer, down to none (2026-12-01).
 */
const MAX_ARTICLES = 5;
const sections = ['news', 'features', 'opinion', 'sports'];
type LatestArticle = {
  href: string;
  section: string;
  title: ReactNode;
  publishedDate: string;
  dateLabel: string;
};

let cached: { expires: number; articles: LatestArticle[] } | undefined;
let pending: Promise<LatestArticle[]> | undefined;

function subscribeToViewport(callback: () => void) {
  const media = window.matchMedia(DRAWER_QUERY);
  media.addEventListener('change', callback);
  return () => media.removeEventListener('change', callback);
}
const articleCount = () => window.matchMedia(DRAWER_QUERY).matches ? MAX_ARTICLES : 0;
const serverSnapshot = () => 0;

function publicationLabel(date: Date, now: Date) {
  const day = troyDay(date);
  const today = troyDay(now);
  if (day === today) return formatRelativeTime(date, now);
  if (Date.parse(today) - Date.parse(day) === 86400000) return 'Yesterday';
  return date.toLocaleDateString('en-US', {
    timeZone: TROY_TIME_ZONE,
    month: 'short',
    day: 'numeric',
    ...(day.slice(0, 4) !== today.slice(0, 4) ? { year: 'numeric' } : {}),
  });
}

async function loadLatest(): Promise<LatestArticle[]> {
  if (cached && cached.expires > Date.now()) return cached.articles;
  if (pending) return pending;
  pending = (async () => {
    const now = new Date();
    const query = new URLSearchParams({
      'where[_status][equals]': 'published',
      'where[publishedDate][less_than_equal]': now.toISOString(),
      sort: '-publishedDate,-id',
      limit: String(MAX_ARTICLES),
      depth: '0',
      'select[_status]': 'true',
      'select[title]': 'true',
      'select[plainTitle]': 'true',
      'select[section]': 'true',
      'select[slug]': 'true',
      'select[publishedDate]': 'true',
    });
    // Use the existing public collection API without staff cookies, requesting
    // only the summary fields this menu displays.
    const response = await fetch(`/api/articles?${query}`, { credentials: 'omit' });
    if (!response.ok) throw new Error('Latest articles request failed');
    const data: { docs?: unknown } = await response.json();
    const articles: LatestArticle[] = [];
    for (const value of Array.isArray(data.docs) ? data.docs : []) {
      if (!value || typeof value !== 'object') continue;
      const article = value as Record<string, unknown>;
      if (article._status !== 'published' || typeof article.section !== 'string' || !sections.includes(article.section)
        || typeof article.slug !== 'string' || !article.slug || typeof article.publishedDate !== 'string') continue;
      const date = new Date(article.publishedDate);
      if (!Number.isFinite(date.getTime()) || date > now) continue;
      const title = extractTextFromLexical(article.title) || article.plainTitle;
      if (typeof title !== 'string' || !title.trim()) continue;
      const href = getArticleUrl({ section: article.section, slug: article.slug, publishedDate: article.publishedDate });
      if (href === '#' || articles.some(item => item.href === href)) continue;
      articles.push({
        href,
        section: article.section,
        title: renderLexicalHeadline(article.title) || title,
        publishedDate: article.publishedDate,
        dateLabel: publicationLabel(date, now),
      });
      if (articles.length === MAX_ARTICLES) break;
    }
    cached = { expires: Date.now() + 60000, articles };
    return articles;
  })().finally(() => { pending = undefined; });
  return pending;
}

export default function DrawerLatestArticles({ isOpen, onLinkClick }: {
  isOpen: boolean;
  onLinkClick: (event: MouseEvent<HTMLAnchorElement>, href: string) => void;
}) {
  const count = useSyncExternalStore(subscribeToViewport, articleCount, serverSnapshot);
  const [articles, setArticles] = useState<LatestArticle[]>([]);
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!isOpen || count === 0) return;
    let active = true;
    void loadLatest().then(items => { if (active) setArticles(items); }).catch(() => {
      // Keep navigation available if the optional latest feed cannot load.
    });
    return () => { active = false; };
  }, [isOpen, count]);

  // Drop stories from the end until the drawer no longer overflows, so it
  // never scrolls; again when the window changes height and when web fonts
  // arrive (text in a fallback font wraps differently). Done on the DOM,
  // before paint, so the dropped ones never show. None fitting hides the
  // "Latest" heading too.
  useLayoutEffect(() => {
    const section = ref.current;
    const panel = section?.closest<HTMLElement>('[role="dialog"]');
    if (!section || !panel) return;
    const fitToPanel = () => {
      const items = Array.from(section.querySelectorAll<HTMLElement>('a'));
      // The drawer's `data-drawer-optional` lines (its tagline) go before the last story does
      const optional = Array.from(panel.querySelectorAll<HTMLElement>('[data-drawer-optional]'));
      const showOptional = (show: boolean) => { for (const el of optional) el.hidden = !show; };
      section.hidden = false;
      showOptional(true);
      for (const item of items) {
        item.hidden = false;
        item.style.removeProperty('border-bottom-width');
      }
      const overflow = () => panel.scrollHeight - panel.clientHeight;
      let over = overflow();
      let n = items.length;
      const drop = () => {
        n -= 1;
        over -= items[n].getBoundingClientRect().height;
        items[n].hidden = true;
      };
      while (n > 1 && over > 0) drop();
      if (n === 1 && over > 0) {
        showOptional(false);
        over = overflow();
        // Not even one fits: it goes, and the tagline comes back
        if (over > 0) {
          drop();
          showOptional(true);
        }
      }
      if (n === 0) section.hidden = true;
      // The last one shown has no rule under it (`last:` sees hidden ones)
      else items[n - 1].style.borderBottomWidth = '0px';
    };
    fitToPanel();
    let height = panel.clientHeight;
    const observer = new ResizeObserver(() => {
      if (panel.clientHeight === height) return;
      height = panel.clientHeight;
      fitToPanel();
    });
    observer.observe(panel);
    let alive = true;
    document.fonts?.ready.then(() => { if (alive) fitToPanel(); });
    return () => { alive = false; observer.disconnect(); };
  }, [articles, count]);

  if (count === 0 || articles.length === 0) return null;
  return (
    <section ref={ref} aria-label="Latest articles" className="pb-2 max-md:pb-0 lg:hidden">
      <h2 className="mb-2 flex items-center gap-3 font-meta text-[10px] font-bold uppercase tracking-[0.16em] text-text-muted">
        Latest<span aria-hidden="true" className="h-px flex-1 bg-rule" />
      </h2>
      {articles.slice(0, count).map(article => (
        <Link
          key={article.href}
          href={article.href}
          onClick={event => onLinkClick(event, article.href)}
          className="group block border-b border-rule py-3 last:border-b-0 focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
        >
          <span className="block font-meta text-[10px] font-semibold uppercase tracking-[0.14em] text-accent">{article.section}</span>
          <span className="mt-1 block font-copy text-[20px] font-normal leading-[1.18] text-text-main group-hover:text-accent [&_strong]:font-normal [&_b]:font-normal">{article.title}</span>
          <time dateTime={article.publishedDate} className="mt-1 block font-meta text-[12px] font-medium leading-[1.3] text-text-muted">{article.dateLabel}</time>
        </Link>
      ))}
    </section>
  );
}
