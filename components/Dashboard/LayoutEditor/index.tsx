'use client';

/**
 * The Homepage Layout editor (the `layout` collection's edit view). What the
 * homepage reads from it: the top's pinned lead (`mainArticle`), the News
 * block's pins and the newsletter box's photo (both in `sectionLayouts`).
 * Everything else on the homepage fills itself (docs/homepage.md).
 *
 * The zodiac skeletons (Aries, Taurus, Gemini) and the custom grid were
 * removed on 2026-12-02. Their old columns (`skeleton`, `grid`, `top1`…
 * `special`) are still in the database, hidden; saving here clears them.
 *
 * The lead can be replaced but not emptied: `main_article_id` is NOT NULL in
 * the database (the baseline migration), so a save without one would fail.
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import {
  DndContext,
  DragOverlay,
  useDraggable,
  useDroppable,
  PointerSensor,
  useSensor,
  useSensors,
  type DragStartEvent,
  type DragEndEvent,
  type CollisionDetection,
  closestCenter,
  pointerWithin,
} from '@dnd-kit/core';
import {
  HOME_NEWS_PIN_STALE_DAYS,
  homeNewsPinsOf,
  resolveHomeNewsPins,
  type HomeNewsPinStatus,
  type HomeNewsStory,
} from '@/lib/homeNews';
import { PitchPositionsEditor, pitchInfoOf, type PitchMediaInfo, type PitchPhotoInfo } from '@/components/admin/PitchPositionsEditor';
import { NO_PITCH_POSITIONS } from '@/lib/pitchPhoto';
import { NO_HOME_NEWSLETTER, readHomeNewsletter, type HomeNewsletterSetting } from '@/lib/homeNewsletter';
import './layout-editor.css';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type MediaImageSize = { url?: string | null } | null | undefined;
type ArticleData = {
  id: number;
  title: Record<string, unknown>;
  plainTitle?: string;
  slug: string;
  section: string;
  publishedDate: string | null;
  createdAt: string;
  featuredImage?:
    | {
        url?: string | null;
        thumbnailURL?: string | null;
        alt?: string | null;
        sizes?: { card?: MediaImageSize; gallery?: MediaImageSize };
      }
    | number
    | null;
  subdeck?: string | null;
  kicker?: string | null;
  authors?: Array<number | { firstName: string; lastName: string }>;
  writeInAuthors?: Array<{ name: string }>;
};

const SECTION_NAMES = ['news', 'features', 'opinion', 'sports'] as const;
type SectionName = typeof SECTION_NAMES[number];

/** A section's saved pins. Only News's are read now (lib/homeNews.ts); the others are kept as saved */
type SectionLayoutData = { pinnedArticles: number[] };
type AllSectionLayouts = Record<SectionName, SectionLayoutData>;

const EMPTY_SECTION_LAYOUTS: AllSectionLayouts = {
  news: { pinnedArticles: [] },
  features: { pinnedArticles: [] },
  opinion: { pinnedArticles: [] },
  sports: { pinnedArticles: [] },
};

/** The top's lead slot's drag-and-drop id */
const LEAD_SLOT = 'top-lead';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Prefer the droppable the pointer is inside, fall back to closestCenter */
const pointerThenCenter: CollisionDetection = (args) => {
  const pointerCollisions = pointerWithin(args);
  if (pointerCollisions.length > 0) return pointerCollisions;
  return closestCenter(args);
};

const SECTION_COLORS: Record<string, string> = {
  news: '#dc2626',
  features: '#7c3aed',
  opinion: '#2563eb',
  sports: '#059669',
};

/** Prefer the small `card` size, then explicit thumbnailURL, then full URL. */
const getImageUrl = (article: ArticleData): string | null => {
  const img = article.featuredImage;
  if (!img || typeof img === 'number') return null;
  return img.sizes?.card?.url || img.thumbnailURL || img.url || null;
};

const getAuthorString = (article: ArticleData): string => {
  const staff = (article.authors || [])
    .filter((a): a is { firstName: string; lastName: string } => typeof a !== 'number')
    .map((a) => `${a.firstName} ${a.lastName}`);
  const writeIns = (article.writeInAuthors || []).map((a) => a.name);
  return [...staff, ...writeIns].join(', ') || '';
};

const formatDate = (d: string | null): string => {
  if (!d) return '';
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

const getAuthorDateString = (article: ArticleData): string => {
  const author = getAuthorString(article);
  const date = formatDate(article.publishedDate);
  if (author && date) return `${author} • ${date}`;
  return author || date;
};

const extractDocId = (): string | null => {
  const parts = window.location.pathname.split('/');
  const idx = parts.indexOf('layout');
  if (idx >= 0 && parts[idx + 1] && parts[idx + 1] !== 'create') return parts[idx + 1];
  return null;
};

const relationId = (val: unknown): number | null => {
  if (typeof val === 'number') return val;
  if (val && typeof val === 'object' && 'id' in val && typeof (val as { id: unknown }).id === 'number') {
    return (val as { id: number }).id;
  }
  return null;
};

// ---------------------------------------------------------------------------
// Draggables
// ---------------------------------------------------------------------------

/** A story sitting in a slot, which can be dragged to another slot or back to the pool */
function DraggableSlotArticle({ article, slotId, children }: {
  article: ArticleData; slotId: string; children: React.ReactNode;
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `slot-article-${slotId}`,
    data: { article, source: 'slot', slotId },
  });
  return (
    <div ref={setNodeRef} {...listeners} {...attributes} className={`le-cell-body ${isDragging ? 'le-dragging' : ''}`}>
      {children}
    </div>
  );
}

function DraggablePoolCard({ article, isUsed }: { article: ArticleData; isUsed: boolean }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `pool-${article.id}`,
    data: { article, source: 'pool' },
  });
  const imageUrl = getImageUrl(article);

  return (
    <div ref={setNodeRef} {...listeners} {...attributes}
      className={`le-pool-card ${isDragging ? 'le-dragging' : ''} ${isUsed ? 'le-used' : ''}`}
    >
      {imageUrl ? (
        <div className="le-pool-thumb"><img src={imageUrl} alt="" /></div>
      ) : (
        <div className="le-pool-thumb le-pool-thumb-empty">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" />
          </svg>
        </div>
      )}
      <div className="le-pool-card-body">
        <div className="le-pool-card-title">{article.plainTitle}</div>
        <div className="le-pool-card-meta">
          <span className="le-section-dot" style={{ background: SECTION_COLORS[article.section] || '#888' }} />
          <span className="le-pool-card-section">{article.section}</span>
          <span className="le-pool-card-date">{formatDate(article.publishedDate)}</span>
        </div>
      </div>
      {isUsed && <div className="le-used-badge">In use</div>}
    </div>
  );
}

function DragOverlayCard({ article }: { article: ArticleData }) {
  const imageUrl = getImageUrl(article);
  return (
    <div className="le-drag-overlay">
      {imageUrl && <div className="le-drag-overlay-img"><img src={imageUrl} alt="" /></div>}
      <div className="le-drag-overlay-body">
        <div className="le-drag-overlay-title">{article.plainTitle}</div>
        <div className="le-drag-overlay-badge" style={{ background: SECTION_COLORS[article.section] || '#888' }}>
          {article.section}
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Slots
// ---------------------------------------------------------------------------

/** A story slot's contents: its photo, section, headline, byline and summary */
function SlotPreview({ article }: { article: ArticleData }) {
  const imageUrl = getImageUrl(article);
  return (
    <div className="le-tau-slot-preview">
      {imageUrl && (
        <div className="le-tau-slot-image">
          <img src={imageUrl} alt="" />
        </div>
      )}
      <div className="le-cell-text">
        <span className="le-cell-badge" style={{ background: SECTION_COLORS[article.section] || '#888' }}>{article.section}</span>
        <div className="le-cell-title">{article.plainTitle}</div>
        <div className="le-cell-author">{getAuthorDateString(article)}</div>
        {article.subdeck && <div className="le-cell-subdeck">{article.subdeck}</div>}
      </div>
    </div>
  );
}

function EmptySlot({ text }: { text: string }) {
  return (
    <div className="le-cell-empty">
      <div className="le-cell-empty-inner">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="16" height="16">
          <path d="M12 5v14M5 12h14" />
        </svg>
        <span>{text}</span>
      </div>
    </div>
  );
}

/** A section block's pin slot (`section-<section>-<index>`) */
function PinSlot({ slotId, label, article, onClear }: {
  slotId: string; label: string; article: ArticleData | null; onClear: () => void;
}) {
  const [, sectionName, index] = slotId.split('-');
  const { isOver, setNodeRef } = useDroppable({
    id: `section-drop-${slotId}`,
    data: { kind: 'section', slotId, sectionName, slotIndex: Number(index) },
  });

  return (
    <div
      ref={setNodeRef}
      className={`le-tau-slot le-tau-slot-feature ${isOver ? 'le-cell-over' : ''} ${article ? 'le-cell-filled' : ''}`}
    >
      <div className="le-tau-slot-label">{label}</div>
      {article ? (
        <DraggableSlotArticle article={article} slotId={slotId}>
          <SlotPreview article={article} />
        </DraggableSlotArticle>
      ) : (
        <EmptySlot text="Drop" />
      )}
      {article && <button className="le-tau-slot-clear" onClick={onClear} title="Unpin">✕</button>}
    </div>
  );
}

/**
 * The top of the homepage (Layout I, lib/homeTop.ts): its lead is the one
 * pinnable story. Every other story in the top fills itself. A lead can be
 * replaced by dropping another story on it, never emptied (see the top of
 * this file).
 */
function TopLeadEditor({ article }: { article: ArticleData | null }) {
  const { isOver, setNodeRef } = useDroppable({ id: 'drop-top-lead', data: { kind: 'lead' } });
  const color = '#111827';
  return (
    <div className="le-section-editor" style={{ borderColor: color }}>
      <div className="le-section-editor-header">
        <div className="le-section-editor-title">
          <span className="le-section-dot-lg" style={{ background: color }} />
          <span>Top of the page</span>
        </div>
        {article && <span className="le-section-pin-count">lead pinned</span>}
      </div>
      <div className="le-section-editor-body">
        <div
          ref={setNodeRef}
          className={`le-tau-slot le-tau-slot-feature ${isOver ? 'le-cell-over' : ''} ${article ? 'le-cell-filled' : ''}`}
          style={{ maxWidth: 420 }}
        >
          <div className="le-tau-slot-label">Lead</div>
          {article ? (
            <DraggableSlotArticle article={article} slotId={LEAD_SLOT}>
              <SlotPreview article={article} />
            </DraggableSlotArticle>
          ) : (
            <EmptySlot text="Drop a story with a photo (needed to save)" />
          )}
        </div>
        <div className="le-section-editor-hint">
          The homepage&rsquo;s top is Layout I. Its lead is the story pinned here; drop another story on it to change it.
          If the pinned story is unpublished or loses its photo, the newest story with a photo leads instead. Every other
          story in the top fills itself from the newest stories in all sections, and the section blocks below skip
          whatever the top shows.
        </div>
      </div>
    </div>
  );
}

/** What the homepage does with each News block pin, in the editor's words */
const HOME_NEWS_PIN_NOTES: Record<Exclude<HomeNewsPinStatus, 'shown'>, string> = {
  stale: `Stale: more than ${HOME_NEWS_PIN_STALE_DAYS} days older than the newest News story. The page is using the newest story instead.`,
  unavailable: 'Not a published News story. The page is using the newest story instead.',
  duplicate: 'Already on the homepage above this slot. The page is using the newest story instead.',
};

/**
 * The homepage's News block (components/FrontPage/HomeNews.tsx): a lead and
 * two stories, each pinnable. Pins live in the News section's pinnedArticles
 * as [lead, story 1, story 2]; the rules are in lib/homeNews.ts. The
 * Student Government boxes beside the lead follow the News Layout editor.
 */
function NewsBlockEditor({ layout, articleMap, articles, above, onRemovePin }: {
  layout: SectionLayoutData;
  articleMap: Map<number, ArticleData>;
  articles: ArticleData[];
  /** Stories pinned in the top of the homepage */
  above: Set<number>;
  onRemovePin: (index: number) => void;
}) {
  const sectionColor = SECTION_COLORS.news;
  const pins = homeNewsPinsOf(layout.pinnedArticles);
  const stories = new Map<number, HomeNewsStory>(
    articles.map((a) => [a.id, { id: a.id, section: a.section, publishedAt: a.publishedDate ?? null, hasPhoto: Boolean(getImageUrl(a)) }]),
  );
  const anchor = articles
    .filter((a) => a.section === 'news' && a.publishedDate)
    .reduce((max, a) => Math.max(max, Date.parse(a.publishedDate as string) || 0), 0);
  const { status } = resolveHomeNewsPins(pins, stories, anchor, above);
  const slotArticle = (id: number | null) => (id !== null ? articleMap.get(id) ?? null : null);
  const note = (s: HomeNewsPinStatus | null) =>
    s && s !== 'shown' ? <div className="le-section-editor-hint" style={{ color: '#b45309' }}>{HOME_NEWS_PIN_NOTES[s]}</div> : null;
  const pinnedCount = [pins.lead, ...pins.cards].filter((id) => id !== null).length;

  return (
    <div className="le-section-editor" style={{ borderColor: sectionColor }}>
      <div className="le-section-editor-header">
        <div className="le-section-editor-title">
          <span className="le-section-dot-lg" style={{ background: sectionColor }} />
          <span>News</span>
        </div>
        {pinnedCount > 0 && <span className="le-section-pin-count">{pinnedCount} pinned</span>}
      </div>
      <div className="le-section-editor-body">
        <div className="le-tau-grid" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
          <div style={{ gridColumn: 'span 2' }}>
            <PinSlot slotId="section-news-0" label="Lead" article={slotArticle(pins.lead)} onClear={() => onRemovePin(0)} />
            {note(status.lead)}
          </div>
          {pins.cards.map((id, i) => (
            <div key={i}>
              <PinSlot
                slotId={`section-news-${i + 1}`}
                label={`Story ${i + 1}`}
                article={slotArticle(id)}
                onClear={() => onRemovePin(i + 1)}
              />
              {note(status.cards[i])}
            </div>
          ))}
        </div>
        <div className="le-section-editor-hint">
          Drag News stories in to pin them. A pin holds for {HOME_NEWS_PIN_STALE_DAYS} days from the newest News story, then
          the slot goes back to filling itself. Empty slots take the newest News stories not shown higher up, those with a photo
          first. The Senate and Executive Board boxes beside the lead follow the News Layout editor.
        </div>
      </div>
    </div>
  );
}

/**
 * Homepage blocks that show the top of their section page (Sports:
 * lib/homeSports.ts; Features: lib/homeFeatures.ts; Opinion:
 * lib/homeOpinion.ts) have no pins here; this panel says what the block shows
 * and links to the section's own editor.
 */
const SECTION_BLOCK_NOTES: Record<Exclude<SectionName, 'news'>, { shows: string; editor: string; collection: string }> = {
  sports: {
    shows: 'the top of /sports: the scores banner, the lead with its scoreboard, and the three Headlines stories',
    editor: 'Sports Layout editor',
    collection: 'sports-page-layout',
  },
  features: {
    shows: 'the top of /features without its pitch: the cover (its pin holds for 42 days), the two newest photo stories and the next four',
    editor: 'Features Layout editor',
    collection: 'features-page-layout',
  },
  opinion: {
    shows: "the newest opinion story with a photo as its lead, the next two newest stories, and Opinion’s Choice (the Opinion Layout's column pins don't apply)",
    editor: 'Opinion Layout editor',
    collection: 'opinion-page-layout',
  },
};

function SectionBlockNote({ section }: { section: Exclude<SectionName, 'news'> }) {
  const note = SECTION_BLOCK_NOTES[section];
  const sectionColor = SECTION_COLORS[section];
  const title = section.charAt(0).toUpperCase() + section.slice(1);
  return (
    <div className="le-section-editor" style={{ borderColor: sectionColor }}>
      <div className="le-section-editor-header">
        <div className="le-section-editor-title">
          <span className="le-section-dot-lg" style={{ background: sectionColor }} />
          <span>{title}</span>
        </div>
      </div>
      <div className="le-section-editor-body">
        <div className="le-section-editor-hint" style={{ fontStyle: 'normal' }}>
          The homepage shows {note.shows}. Change them in the{' '}
          {/* "create" opens the section's one layout (its editor loads it, or makes it if there's none) */}
          <Link href={`/newsroom/collections/${note.collection}/create`} style={{ color: sectionColor, textDecoration: 'underline' }}>
            {note.editor}
          </Link>
          . A story already pinned in the top of the homepage is skipped there, and the next newest takes its place.
        </div>
      </div>
    </div>
  );
}

/** The story list, which also takes stories dragged out of a slot (unpinning them) */
function PoolDropZone({ children }: { children: React.ReactNode }) {
  const { isOver, setNodeRef } = useDroppable({
    id: 'pool-drop-zone',
    data: { pool: true },
  });

  return (
    <div ref={setNodeRef} className={`le-pool ${isOver ? 'le-pool-drop-active' : ''}`}>
      {children}
    </div>
  );
}

/**
 * The homepage newsletter box's photo (components/FrontPage/top/NewsletterSignup):
 * drop a story to use its featured photo, then place it per screen below.
 * Empty, the box uses the Get involved page's photo. Saved in
 * `sectionLayouts.newsletter` (lib/homeNewsletter.ts).
 */
function NewsletterPhotoEditor({
  preview,
  missing,
  positions,
  onClear,
  onPositions,
}: {
  preview: PitchPhotoInfo | null;
  /** The saved photo couldn't be loaded (deleted from Media); the page falls back */
  missing: boolean;
  positions: HomeNewsletterSetting['positions'];
  onClear: () => void;
  onPositions: (next: HomeNewsletterSetting['positions']) => void;
}) {
  const { isOver, setNodeRef } = useDroppable({ id: 'drop-newsletter-photo', data: { kind: 'newsletter-photo' } });
  return (
    <div className="le-section-editor" style={{ borderColor: '#6b7280' }}>
      <div className="le-section-editor-header">
        <div className="le-section-editor-title">
          <span className="le-section-dot-lg" style={{ background: '#6b7280' }} />
          <span>Newsletter box</span>
        </div>
      </div>
      <div className="le-section-editor-body">
        <div
          ref={setNodeRef}
          className={`le-tau-slot le-tau-slot-feature ${isOver ? 'le-cell-over' : ''} ${preview ? 'le-cell-filled' : ''}`}
          style={{ maxWidth: 360 }}
        >
          <div className="le-tau-slot-label">Photo</div>
          {(preview || missing) && (
            <button className="le-tau-slot-clear" onClick={onClear} title="Remove photo">✕</button>
          )}
          {preview ? (
            <div className="le-tau-slot-preview">
              <div className="le-tau-slot-image">
                <img src={preview.url} alt="" />
              </div>
              {preview.title && (
                <div className="le-cell-text">
                  <div className="le-cell-author">From: {preview.title}</div>
                </div>
              )}
            </div>
          ) : (
            <div className="le-cell-empty">
              <div className="le-cell-empty-inner">
                <span>
                  {missing
                    ? 'The picked photo was deleted: the box uses the Get involved photo'
                    : 'Drop a story to use its photo (empty: the Get involved photo)'}
                </span>
              </div>
            </div>
          )}
        </div>
        {preview && (
          <PitchPositionsEditor
            photo={preview}
            positions={positions}
            onChange={onPositions}
            page="/"
            pageName="home"
            heading="Newsletter photo position"
            labelClassName="le-tau-slot-label"
            boxSelector="[data-newsletter-box]"
          />
        )}
        <div className="le-section-editor-hint">
          The box asking readers to join the newsletter waitlist: second in the top&rsquo;s left column on computers and
          tablets, after the first opinion piece on phones. Its photo stays put while the page scrolls past, as on Get
          involved. Press Save to keep a new photo or position.
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main Editor
// ---------------------------------------------------------------------------

export function LayoutEditor() {
  const [lead, setLead] = useState<number | null>(null);
  const [sectionLayouts, setSectionLayouts] = useState<AllSectionLayouts>({ ...EMPTY_SECTION_LAYOUTS });
  const [newsletter, setNewsletter] = useState<HomeNewsletterSetting>(NO_HOME_NEWSLETTER);
  const [newsletterPreview, setNewsletterPreview] = useState<PitchPhotoInfo | null>(null);
  const [articles, setArticles] = useState<ArticleData[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [sectionFilter, setSectionFilter] = useState('all');
  const [activeArticle, setActiveArticle] = useState<ArticleData | null>(null);
  const docIdRef = useRef<string | null>(null);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));

  const articleMap = new Map(articles.map((a) => [a.id, a]));
  const topIds = new Set<number>(lead !== null ? [lead] : []);
  const usedIds = new Set<number>(topIds);
  for (const sec of SECTION_NAMES) {
    for (const id of sectionLayouts[sec].pinnedArticles) if (id) usedIds.add(id);
  }

  // ---- Fetch ----
  useEffect(() => {
    (async () => {
      try {
        const artRes = await fetch(
          '/api/articles?where[_status][equals]=published&sort=-publishedDate&limit=100&depth=1' +
          '&select[title]=true&select[plainTitle]=true&select[slug]=true&select[section]=true&select[publishedDate]=true' +
          '&select[createdAt]=true&select[featuredImage]=true&select[subdeck]=true&select[kicker]=true' +
          '&select[authors]=true&select[writeInAuthors]=true',
        );
        const artData = await artRes.json();
        setArticles(artData.docs || []);

        // There is ONE homepage layout document. Prefer URL-id, else the
        // single existing doc, else create one.
        let id = extractDocId();
        let layoutData: Record<string, unknown> | null = null;

        if (id) {
          const layoutRes = await fetch(`/api/layout/${id}?depth=0`);
          if (layoutRes.ok) { layoutData = await layoutRes.json(); } else { id = null; }
        }
        if (!id) {
          const listRes = await fetch('/api/layout?limit=1&depth=0&sort=-updatedAt');
          const listData = await listRes.json();
          if (listData.docs?.length > 0) {
            layoutData = listData.docs[0];
            id = String((layoutData as Record<string, unknown>).id);
          }
        }
        if (!id) {
          const createRes = await fetch('/api/layout', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name: 'Homepage Layout' }),
          });
          if (createRes.ok) { const c = await createRes.json(); id = String(c.doc.id); layoutData = c.doc; }
        }
        docIdRef.current = id;

        if (layoutData) {
          // The top's lead: what the homepage reads (app/(frontend)/page.tsx)
          setLead(relationId(layoutData.mainArticle));

          const sectionLayoutsData = layoutData.sectionLayouts;
          if (sectionLayoutsData && typeof sectionLayoutsData === 'object') {
            const sl = sectionLayoutsData as Record<string, { pinnedArticles?: number[] }>;
            const loaded = { ...EMPTY_SECTION_LAYOUTS };
            for (const sec of SECTION_NAMES) {
              if (sl[sec]) loaded[sec] = { pinnedArticles: sl[sec].pinnedArticles || [] };
            }
            setSectionLayouts(loaded);
          }

          // The newsletter box's photo and its positions
          const nl = readHomeNewsletter(sectionLayoutsData);
          setNewsletter(nl);
          // A photo that won't load shows as missing in its slot, not as a failed editor
          if (nl.photo != null) {
            const media = await fetch(`/api/media/${nl.photo}?depth=0`)
              .then((r) => (r.ok ? (r.json() as Promise<PitchMediaInfo>) : null))
              .catch(() => null);
            if (media) setNewsletterPreview(pitchInfoOf(media));
          }
        }
      } catch (err) { setError('Failed to load data'); console.error(err); } finally { setLoading(false); }
    })();
  }, []);

  const markDirty = useCallback(() => setSaved(false), []);

  // ---- Section pins ----
  const updateSectionPin = useCallback((section: SectionName, index: number, articleId: number | null) => {
    setSectionLayouts((prev) => {
      const pins = [...prev[section].pinnedArticles];
      while (pins.length <= index) pins.push(0);
      pins[index] = articleId ?? 0;
      return { ...prev, [section]: { pinnedArticles: pins } };
    });
    markDirty();
  }, [markDirty]);

  /** `section-<section>-<index>` → its section and index */
  const sectionSlotOf = (slotId: string): { section: SectionName; index: number } | null => {
    const [kind, section, index] = slotId.split('-');
    return kind === 'section' && (SECTION_NAMES as readonly string[]).includes(section)
      ? { section: section as SectionName, index: Number(index) }
      : null;
  };

  // ---- DnD ----
  const handleDragStart = (event: DragStartEvent) => {
    const data = event.active.data.current;
    if (data?.article) setActiveArticle(data.article);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveArticle(null);
    const { active, over } = event;
    if (!over) return;
    const activeData = active.data.current;
    const overData = over.data.current;
    if (!activeData?.article) return;
    const dragged = activeData.article as ArticleData;
    const sourceSlot = activeData.source === 'slot' ? (activeData.slotId as string) : null;
    // Unpins a story dragged out of a News slot; the lead stays (it can't be empty)
    const clearSource = () => {
      const from = sourceSlot ? sectionSlotOf(sourceSlot) : null;
      if (from) updateSectionPin(from.section, from.index, null);
    };

    // Dropped back on the story list: unpin it
    if (overData?.pool === true) {
      if (sourceSlot && sourceSlot !== LEAD_SLOT) { clearSource(); markDirty(); }
      return;
    }

    // The newsletter box takes the story's featured photo; the story stays where it is
    if (overData?.kind === 'newsletter-photo') {
      const image = dragged.featuredImage;
      const media = image && typeof image === 'object' ? (image as PitchMediaInfo & { id?: number }) : null;
      const info = media?.id ? pitchInfoOf(media, dragged.plainTitle) : null;
      if (!media?.id || !info) {
        setError(`"${dragged.plainTitle || 'Untitled'}" has no featured image, so it can't give the newsletter box its photo.`);
        return;
      }
      const photoId = media.id;
      setNewsletter((prev) => ({
        photo: photoId,
        positions: prev.photo === photoId ? prev.positions : { ...NO_PITCH_POSITIONS },
      }));
      setNewsletterPreview(info);
      setError(null);
      markDirty();
      return;
    }

    // The top's lead: a story with a photo
    if (overData?.kind === 'lead') {
      if (sourceSlot === LEAD_SLOT) return;
      if (!getImageUrl(dragged)) {
        setError(`"${dragged.plainTitle || 'Untitled'}" has no featured image, and the lead needs one.`);
        return;
      }
      clearSource();
      setLead(dragged.id);
      setError(null);
      markDirty();
      return;
    }

    // A section block's pin slot
    if (overData?.kind === 'section') {
      const sectionName = overData.sectionName as SectionName;
      const slotIndex = overData.slotIndex as number;
      // The homepage News block takes News stories only
      if (sectionName === 'news' && dragged.section !== 'news') return;
      const from = sourceSlot ? sectionSlotOf(sourceSlot) : null;
      if (from && from.section === sectionName && from.index === slotIndex) return;
      // Moving between pin slots swaps them (a story dragged from the lead is copied: the lead stays)
      const displaced = sectionLayouts[sectionName].pinnedArticles[slotIndex] || null;
      if (from) updateSectionPin(from.section, from.index, displaced);
      updateSectionPin(sectionName, slotIndex, dragged.id);
      markDirty();
    }
  };

  // ---- Save ----
  const handleSave = async () => {
    if (lead === null) {
      setError('Pin a lead story before saving: the homepage layout needs one.');
      return;
    }
    // Every pinned story must be published
    const pinned = new Set<number>(usedIds);
    const unpublished = [...pinned]
      .map((id) => articleMap.get(id))
      .filter((a): a is ArticleData => Boolean(a && !a.publishedDate))
      .map((a) => a.plainTitle || 'Untitled');
    if (unpublished.length > 0) {
      setError(`Can't save: ${unpublished.length} unpublished stor${unpublished.length > 1 ? 'ies' : 'y'} pinned — ${unpublished.slice(0, 3).join(', ')}${unpublished.length > 3 ? '...' : ''}`);
      return;
    }

    setSaving(true); setError(null);
    try {
      // Section pins keep their length so empty slots keep their place; only trailing empties go
      const cleanSectionLayouts: Record<string, SectionLayoutData | HomeNewsletterSetting> = {};
      for (const sec of SECTION_NAMES) {
        const pins = [...sectionLayouts[sec].pinnedArticles];
        while (pins.length > 0 && pins[pins.length - 1] === 0) pins.pop();
        cleanSectionLayouts[sec] = { pinnedArticles: pins };
      }
      // Not a section: the newsletter box's photo (lib/homeNewsletter.ts), kept here so no migration is needed
      cleanSectionLayouts.newsletter = newsletter;

      const layoutName = 'Homepage Layout';
      const body: Record<string, unknown> = {
        name: layoutName,
        sectionLayouts: cleanSectionLayouts,
        mainArticle: lead,
        // The removed skeletons' data, cleared so nothing reads a stale arrangement
        skeleton: 'custom',
        grid: null,
        top1: null, top2: null, top3: null, top4: null,
        op1: null, op2: null, op3: null, op4: null, special: null,
      };
      let id = docIdRef.current;
      if (id) {
        const res = await fetch(`/api/layout/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
        if (!res.ok) throw new Error(`Save failed (${res.status}): ${await res.text()}`);
      } else {
        const res = await fetch('/api/layout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
        if (!res.ok) throw new Error(`Create failed (${res.status}): ${await res.text()}`);
        const data = await res.json();
        id = String(data.doc.id); docIdRef.current = id;
        window.history.replaceState(null, '', `/newsroom/collections/layout/${id}`);
      }
      setSaved(true);
    } catch (err) { setError(err instanceof Error ? err.message : 'Failed to save'); console.error('Layout save error:', err); } finally { setSaving(false); }
  };

  // ---- Filter pool ----
  const filteredArticles = articles.filter((a) => {
    if (sectionFilter !== 'all' && a.section !== sectionFilter) return false;
    if (search && !(a.plainTitle || '').toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  if (loading) {
    return <div className="le-loading"><div className="le-loading-spinner" /><p>Loading layout editor...</p></div>;
  }

  const leadArticle = lead !== null ? articleMap.get(lead) ?? null : null;

  return (
    <DndContext sensors={sensors} collisionDetection={pointerThenCenter} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
      <div className="le-root">
        <div className="le-toolbar">
          <div className="le-toolbar-left">
            <h1 className="le-toolbar-title">Front Page</h1>
            <span className="le-toolbar-subtitle">
              Layout I &middot; {usedIds.size} pinned &middot; history via &ldquo;Versions&rdquo;
            </span>
          </div>
          <div className="le-toolbar-right">
            {error && <span className="le-toolbar-error">{error}</span>}
            <button className={`le-save-btn ${saved ? 'le-save-btn-saved' : 'le-save-btn-unsaved'}`} onClick={handleSave} disabled={saving || saved}>
              {saving ? 'Saving...' : saved ? 'Saved' : 'Save'}
            </button>
          </div>
        </div>

        <div className="le-body">
          <div className="le-canvas">
            <div className="le-section-editors">
              <TopLeadEditor article={leadArticle} />
              <NewsletterPhotoEditor
                preview={newsletterPreview}
                missing={newsletter.photo != null && !newsletterPreview}
                positions={newsletter.positions}
                onClear={() => {
                  setNewsletter({ photo: null, positions: { ...NO_PITCH_POSITIONS } });
                  setNewsletterPreview(null);
                  markDirty();
                }}
                onPositions={(next) => {
                  setNewsletter((prev) => ({ ...prev, positions: next }));
                  markDirty();
                }}
              />
            </div>

            {/* The section blocks under the top */}
            <div className="le-section-editors">
              <div className="le-section-editors-header">
                <h2 className="le-section-editors-title">Section blocks</h2>
                <span className="le-section-editors-subtitle">Pin News stories here; the other blocks follow their own section editors.</span>
              </div>
              <NewsBlockEditor
                layout={sectionLayouts.news}
                articleMap={articleMap}
                articles={articles}
                above={topIds}
                onRemovePin={(index) => updateSectionPin('news', index, null)}
              />
              <SectionBlockNote section="sports" />
              <SectionBlockNote section="features" />
              <SectionBlockNote section="opinion" />
            </div>
          </div>

          <PoolDropZone>
            <div className="le-pool-header">
              <h2 className="le-pool-title">Articles</h2>
              <span className="le-pool-count">{filteredArticles.length}</span>
            </div>
            <input type="text" className="le-pool-search" placeholder="Search articles..." value={search} onChange={(e) => setSearch(e.target.value)} />
            <div className="le-pool-filters">
              {(['all', 'news', 'features', 'opinion', 'sports'] as const).map((s) => (
                <button key={s} className={`le-filter-pill ${sectionFilter === s ? 'le-filter-active' : ''}`}
                  onClick={() => setSectionFilter(s)}
                  style={sectionFilter === s && s !== 'all' ? { background: SECTION_COLORS[s], borderColor: SECTION_COLORS[s] } : undefined}
                >{s === 'all' ? 'All' : s.charAt(0).toUpperCase() + s.slice(1)}</button>
              ))}
            </div>
            <div className="le-pool-list">
              {filteredArticles.map((article) => (
                <DraggablePoolCard key={article.id} article={article} isUsed={usedIds.has(article.id)} />
              ))}
              {filteredArticles.length === 0 && <div className="le-pool-empty">No articles found</div>}
            </div>
          </PoolDropZone>
        </div>
      </div>

      <DragOverlay dropAnimation={null}>
        {activeArticle ? <DragOverlayCard article={activeArticle} /> : null}
      </DragOverlay>
    </DndContext>
  );
}
