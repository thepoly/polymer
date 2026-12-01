"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ArrowUpRight, ChevronLeft, ChevronRight, Download, Expand, X } from "lucide-react";
import { PRINT_ARCHIVE_URL } from "@/lib/printArchive";
import type { PrintIssue, PrintPage } from "@/lib/printIssue";
import { usePageTurn } from "./usePageTurn";

/**
 * The current print issue, read page by page (modelled on the Baylor
 * Lariat's "Current print issue").
 *
 * - Tablets and computers: two facing pages, as the paper lies open. The
 *   front page opens on the right, with the issue's details on the left
 *   where the inside cover would be; the last page sits on the left, with a
 *   closing card on the right. So the frame is always full.
 * - Phones: one page at a time.
 * - Pages turn like paper (`usePageTurn`, a WebGL curl): click either side
 *   (on facing pages, not within SPINE_SAFE_PX of the spine), drag a page by
 *   hand, or use the arrow buttons or keys. "Full screen" under the pages
 *   opens the reader at the larger images; "PDF" downloads the issue.
 */

type Spread = { left: PrintPage | "info" | "end" | null; right: PrintPage | "info" | "end" | null };

/** [info | 1], [2 | 3], … and the last page on the left with the closing card when the count is even */
function spreadsOf(pages: PrintPage[]): Spread[] {
  const out: Spread[] = [{ left: "info", right: pages[0] ?? null }];
  for (let i = 1; i < pages.length; i += 2) out.push({ left: pages[i], right: pages[i + 1] ?? "end" });
  return out;
}

const longDate = (iso: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "America/New_York" });

const pageAlt = (page: PrintPage, issue: PrintIssue) => `Page ${page.number} of The Polytechnic, ${longDate(issue.date)}`;

/** On facing pages, clicks this close to the spine (either side) don't turn */
const SPINE_SAFE_PX = 20;

const actionClass =
  "inline-flex items-center gap-1.5 font-semibold text-text-main transition-colors hover:text-accent focus-visible:outline-2 focus-visible:outline-accent";

/** Arrows beside the spread, centred on its height */
const SIDE_ARROW = "absolute top-1/2 z-10 -translate-y-1/2";

/**
 * A bare chevron: no disc, border or shadow. It never sits on the paper
 * (beside the spread, in the phone's footer, in the reader's margin), so it
 * needs nothing behind it. Red on hover, nudged the way it turns; hidden
 * when there's no page that way. 44px to hit, whatever the drawn size.
 */
function ArrowButton({
  dir,
  label,
  onClick,
  disabled,
  size = "h-8 w-8",
  light = false,
  className = "",
}: {
  dir: -1 | 1;
  label: string;
  onClick: () => void;
  disabled: boolean;
  /** The chevron's drawn size */
  size?: string;
  /** White, for the reader's dark backdrop */
  light?: boolean;
  className?: string;
}) {
  const Icon = dir < 0 ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      // With no page that way, it fades out sliding off the way it points,
      // and glides back in when there is one again
      className={`group/arrow flex h-11 w-11 shrink-0 items-center justify-center transition-[color,opacity,translate] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:text-accent disabled:pointer-events-none disabled:opacity-0 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-accent ${
        dir < 0 ? "disabled:-translate-x-2" : "disabled:translate-x-2"
      } ${light ? "text-white" : "text-text-main"} ${className}`}
    >
      <Icon
        aria-hidden="true"
        strokeWidth={1.25}
        className={`${size} transition-transform motion-reduce:transition-none ${dir < 0 ? "group-hover/arrow:-translate-x-0.5" : "group-hover/arrow:translate-x-0.5"}`}
      />
    </button>
  );
}

/** Turns with the arrow keys while focus is inside `ref` */
function useArrowKeys(ref: React.RefObject<HTMLElement | null>, prev: () => void, next: () => void) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") { e.preventDefault(); prev(); }
      if (e.key === "ArrowRight") { e.preventDefault(); next(); }
    };
    el.addEventListener("keydown", onKey);
    return () => el.removeEventListener("keydown", onKey);
  }, [ref, prev, next]);
}

/** Horizontal swipe on touch screens */
function useSwipe(prev: () => void, next: () => void) {
  const start = useRef<{ x: number; y: number } | null>(null);
  return {
    onTouchStart: (e: React.TouchEvent) => {
      start.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    },
    onTouchEnd: (e: React.TouchEvent) => {
      const s = start.current;
      start.current = null;
      if (!s) return;
      const dx = e.changedTouches[0].clientX - s.x;
      const dy = e.changedTouches[0].clientY - s.y;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) (dx < 0 ? next : prev)();
    },
  };
}

/**
 * Left of the front page: which issue this is, volume and edition first,
 * then the date. Type scales with the card (`cqw`), so it fills the half
 * page in Layout I's column and in the wider band alike. The actions live
 * under the pages.
 */
function IssueCard({ issue }: { issue: PrintIssue }) {
  const hasVolume = Boolean(issue.volume && issue.edition);
  return (
    <div className="@container flex h-full flex-col justify-center bg-bg-main p-[10%]">
      <p className="font-meta text-[clamp(11px,6.5cqw,15px)] font-semibold uppercase tracking-[0.1em] text-accent dark:text-[#d96b76]">
        Current edition
      </p>
      <p className="mt-[0.35em] font-copy text-[clamp(22px,17cqw,48px)] font-medium leading-[1.05] text-text-main">
        {hasVolume ? (
          <>
            <span className="block">Vol. {issue.volume}</span>
            <span className="block">Ed. {issue.edition}</span>
          </>
        ) : (
          longDate(issue.date)
        )}
      </p>
      {hasVolume && <p className="mt-[0.5em] font-meta text-[clamp(13px,8cqw,20px)] text-text-muted">{longDate(issue.date)}</p>}
    </div>
  );
}

/**
 * Hover (or keyboard focus) on the `group/back` around it: a red underline
 * draws in from the left and each letter turns red as the line reaches it,
 * the way the masthead's section bar inks the sections it slides under
 * (components/slidingBar.ts, same 420ms and easing). A red copy of the text
 * sits over it, cut to the line's span.
 */
function InkSweep({ children }: { children: string }) {
  const timing = "duration-[420ms] ease-[cubic-bezier(0.65,0,0.35,1)] motion-reduce:transition-none";
  return (
    <span className="relative inline-block">
      {/* The line: a background on each line of text (box-decoration-clone),
          so it draws under every line when the words wrap */}
      <span
        className={`box-decoration-clone bg-[linear-gradient(var(--color-accent),var(--color-accent))] bg-[length:0%_2px] bg-left-bottom bg-no-repeat pb-[0.2em] transition-[background-size] group-hover/back:bg-[length:100%_2px] group-focus-visible/back:bg-[length:100%_2px] dark:bg-[linear-gradient(#d96b76,#d96b76)] ${timing}`}
      >
        {children}
      </span>
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 select-none text-accent [clip-path:inset(0_100%_0_0)] transition-[clip-path] group-hover/back:[clip-path:inset(0_0_0_0)] group-focus-visible/back:[clip-path:inset(0_0_0_0)] dark:text-[#d96b76] ${timing}`}
      >
        {children}
      </span>
    </span>
  );
}

/**
 * Right of the last page: where to read older issues (the Folsom Library's
 * scans until past issues live on the site), sized like `IssueCard`.
 * Clicks here aren't also clicks on the book behind it.
 */
function EndCard({ onRestart }: { onRestart: () => void }) {
  return (
    <div className="@container flex h-full flex-col items-start justify-center bg-bg-main p-[10%]">
      <p className="font-meta text-[clamp(11px,6.5cqw,15px)] font-semibold uppercase tracking-[0.1em] text-accent dark:text-[#d96b76]">
        Past issues
      </p>
      <a
        href={PRINT_ARCHIVE_URL}
        target="_blank"
        rel="noopener noreferrer"
        onClick={(e) => e.stopPropagation()}
        className="group mt-[0.35em] font-copy text-[clamp(22px,17cqw,48px)] font-medium leading-[1.05] text-text-main transition-colors hover:text-accent focus-visible:outline-2 focus-visible:outline-accent"
      >
        {/* Two set lines, the arrow ending the first, so it never wraps alone */}
        <span className="block whitespace-nowrap">
          Browse the
          <ArrowUpRight aria-hidden="true" className="ml-[0.15em] inline h-[0.7em] w-[0.7em] align-baseline transition-transform group-hover:-translate-y-[0.06em] group-hover:translate-x-[0.06em]" />
        </span>
        <span className="block whitespace-nowrap">print archive</span>
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onRestart();
        }}
        className="group/back mt-[0.9em] text-left font-meta text-[clamp(13px,8cqw,20px)] font-semibold text-text-muted focus-visible:outline-2 focus-visible:outline-accent"
      >
        <InkSweep>Back to the front page</InkSweep>
      </button>
    </div>
  );
}

function PageImage({ page, issue, large = false, priority = false }: { page: PrintPage; issue: PrintIssue; large?: boolean; priority?: boolean }) {
  return (
    <Image
      src={large ? page.srcLarge : page.src}
      alt={pageAlt(page, issue)}
      width={page.width}
      height={page.height}
      priority={priority}
      unoptimized
      className="block h-auto w-full bg-white"
    />
  );
}

/** Full-screen reader: the same spread (or page, on phones) at the large images */
function Reader({
  issue,
  spreads,
  spread,
  setSpread,
  single,
  page,
  setPage,
  onClose,
}: {
  issue: PrintIssue;
  spreads: Spread[];
  spread: number;
  setSpread: (n: number) => void;
  single: boolean;
  page: number;
  setPage: (n: number) => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const count = single ? issue.pages.length : spreads.length;
  const at = single ? page : spread;
  const go = useCallback((n: number) => (single ? setPage : setSpread)(Math.max(0, Math.min(count - 1, n))), [single, setPage, setSpread, count]);
  const prev = useCallback(() => go(at - 1), [go, at]);
  const next = useCallback(() => go(at + 1), [go, at]);
  useArrowKeys(ref, prev, next);
  const swipe = useSwipe(prev, next);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose]);

  const s = spreads[spread];
  const shown: PrintPage[] = single
    ? [issue.pages[page]]
    : ([s.left, s.right].filter((p) => p && typeof p === "object") as PrintPage[]);
  const label = shown.map((p) => p.number).join("–");

  return (
    <div
      ref={ref}
      role="dialog"
      aria-modal="true"
      aria-label={`The Polytechnic print edition, ${longDate(issue.date)}`}
      className="fixed inset-0 z-[200] flex flex-col bg-[rgba(12,12,12,0.94)] text-white"
      {...swipe}
    >
      <div className="flex items-center justify-between px-4 py-3 font-meta text-[14px]">
        <span>
          {longDate(issue.date)} · Page{shown.length > 1 ? "s" : ""} {label} of {issue.pages.length}
        </span>
        <div className="flex items-center gap-4">
          <a href={issue.pdfUrl} download className="inline-flex items-center gap-1.5 hover:underline">
            <Download aria-hidden="true" className="h-4 w-4" /> PDF
          </a>
          <button ref={closeRef} type="button" onClick={onClose} aria-label="Close the reader" className="rounded p-1 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white">
            <X aria-hidden="true" className="h-6 w-6" />
          </button>
        </div>
      </div>
      <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-auto px-14 pb-6">
        <div className="flex h-full max-h-full items-start justify-center gap-0">
          {shown.map((p) => (
            <Image
              key={p.number}
              src={p.srcLarge}
              alt={pageAlt(p, issue)}
              width={p.width}
              height={p.height}
              unoptimized
              className="block h-full max-h-full w-auto bg-white object-contain"
            />
          ))}
        </div>
        <ArrowButton dir={-1} label="Previous pages" onClick={prev} disabled={at === 0} light size="h-10 w-10" className={`${SIDE_ARROW} left-2`} />
        <ArrowButton dir={1} label="Next pages" onClick={next} disabled={at === count - 1} light size="h-10 w-10" className={`${SIDE_ARROW} right-2`} />
      </div>
    </div>
  );
}

const isPage = (side: Spread["left"] | undefined): side is PrintPage => !!side && typeof side === "object";

/**
 * `compact`: Layout I's middle column: smaller type under the pages. (The
 * cards scale with their own width either way.)
 */
export default function PrintEdition({ issue, compact = false }: { issue: PrintIssue; compact?: boolean }) {
  const spreads = spreadsOf(issue.pages);
  const [spread, setSpread] = useState(0);
  const [page, setPage] = useState(0);
  const [reader, setReader] = useState<null | { single: boolean }>(null);
  const wideRef = useRef<HTMLDivElement>(null);
  const narrowRef = useRef<HTMLDivElement>(null);
  const wideBook = useRef<HTMLDivElement>(null);
  const narrowBook = useRef<HTMLDivElement>(null);
  const wideCanvas = useRef<HTMLCanvasElement>(null);
  const narrowCanvas = useRef<HTMLCanvasElement>(null);

  const goSpread = useCallback((n: number) => setSpread(Math.max(0, Math.min(spreads.length - 1, n))), [spreads.length]);
  const goPage = useCallback((n: number) => setPage(Math.max(0, Math.min(issue.pages.length - 1, n))), [issue.pages.length]);

  // Facing pages: the right page turns over onto the left
  const wide = usePageTurn({
    mode: "spread",
    count: spreads.length,
    index: spread,
    setIndex: goSpread,
    faces: (a) => {
      const front = spreads[a]?.right;
      const back = spreads[a + 1]?.left;
      if (!isPage(front) || !isPage(back)) return null;
      const under = [spreads[a].left, spreads[a + 1].right].filter(isPage).map((p) => p.src);
      return { front: front.src, back: back.src, under };
    },
    book: wideBook,
    canvas: wideCanvas,
  });
  // One page at a time: it turns away to the left, showing plain paper behind
  const narrow = usePageTurn({
    mode: "single",
    count: issue.pages.length,
    index: page,
    setIndex: goPage,
    faces: (a) => {
      const front = issue.pages[a];
      const under = issue.pages[a + 1];
      return front && under ? { front: front.src, back: null, under: [under.src] } : null;
    },
    book: narrowBook,
    canvas: narrowCanvas,
  });
  useArrowKeys(wideRef, wide.prev, wide.next);
  useArrowKeys(narrowRef, narrow.prev, narrow.next);
  const closeReader = useCallback(() => setReader(null), []);

  const s = spreads[spread];
  // Mid-turn, the pages beneath the turning one
  const shown: Spread = wide.pair === null ? s : { left: spreads[wide.pair].left, right: spreads[wide.pair + 1].right };
  const shownPage = narrow.pair === null ? page : narrow.pair + 1;
  const spreadPages = [s.left, s.right].filter(isPage);
  const spreadLabel =
    spreadPages.length === 0 ? "" : `Page${spreadPages.length > 1 ? "s" : ""} ${spreadPages.map((p) => p.number).join("–")} of ${issue.pages.length}`;

  const half = (side: Spread["left"], key: string) => {
    if (side === "info") return <IssueCard key={key} issue={issue} />;
    // Riffles back to the front page (usePageTurn's rewind)
    if (side === "end") return <EndCard key={key} onRestart={wide.rewind} />;
    if (!side) return <div key={key} />;
    return <PageImage key={key} page={side} issue={issue} priority={false} />;
  };

  // A click on the left page turns back, on the right page forward. Facing
  // pages ignore clicks next to the spine. (A drag never counts as a click:
  // usePageTurn swallows the click that ends one.)
  const turnOnClick = (e: React.MouseEvent<HTMLElement>, turn: { prev: () => void; next: () => void }, spine: boolean) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const middle = rect.width / 2;
    if (spine && Math.abs(x - middle) < SPINE_SAFE_PX) return;
    (x < middle ? turn.prev : turn.next)();
  };

  const actions = (single: boolean) => (
    <span className="flex items-center gap-4">
      <button type="button" onClick={() => setReader({ single })} className={actionClass}>
        <Expand aria-hidden="true" className="h-3.5 w-3.5" /> Full screen
      </button>
      <a href={issue.pdfUrl} download className={actionClass}>
        <Download aria-hidden="true" className="h-3.5 w-3.5" /> PDF
      </a>
    </span>
  );
  const footerClass = `flex items-center justify-between font-meta text-text-muted ${compact ? "text-[12px]" : "text-[13px]"}`;

  return (
    <div>
      {/* Tablets and computers: facing pages, inset 48px a side so the
          arrows sit beside them, never on the paper. */}
      <div ref={wideRef} tabIndex={-1} className="hidden outline-none md:block" aria-roledescription="print edition">
        <div className="relative px-12">
          <div
            ref={wideBook}
            className="relative grid cursor-pointer touch-pan-y select-none grid-cols-2 border border-rule shadow-[0_1px_2px_rgba(0,0,0,0.08)]"
            style={{ aspectRatio: `${(issue.pages[0].width * 2) / issue.pages[0].height}` }}
            onClick={(e) => turnOnClick(e, wide, true)}
            {...wide.gesture}
          >
            {half(shown.left, "l")}
            {half(shown.right, "r")}
            <canvas ref={wideCanvas} aria-hidden="true" className="pointer-events-none invisible absolute z-[5]" />
          </div>
          <ArrowButton dir={-1} label="Previous pages" onClick={wide.prev} disabled={spread === 0} className={`${SIDE_ARROW} left-0`} />
          <ArrowButton dir={1} label="Next pages" onClick={wide.next} disabled={spread === spreads.length - 1} className={`${SIDE_ARROW} right-0`} />
        </div>
        <div className={`${footerClass} mx-12 ${compact ? "mt-2" : "mt-3"}`}>
          <span aria-live="polite">{spreadLabel || "The cover"}</span>
          {actions(false)}
        </div>
      </div>

      {/* Phones: one page at a time; the left half turns back, the right forward */}
      <div ref={narrowRef} tabIndex={-1} className="relative outline-none md:hidden">
        <div
          ref={narrowBook}
          className="relative cursor-pointer touch-pan-y select-none border border-rule"
          onClick={(e) => turnOnClick(e, narrow, false)}
          {...narrow.gesture}
        >
          <PageImage page={issue.pages[shownPage]} issue={issue} />
          <canvas ref={narrowCanvas} aria-hidden="true" className="pointer-events-none invisible absolute z-[5]" />
        </div>
        {/* The arrows bracket the page count, off the paper */}
        <div className={`${footerClass} mt-1`}>
          <span className="-ml-3 flex items-center">
            <ArrowButton dir={-1} label="Previous page" onClick={narrow.prev} disabled={page === 0} size="h-6 w-6" />
            <span aria-live="polite" className="tabular-nums">
              Page {page + 1} of {issue.pages.length}
            </span>
            <ArrowButton dir={1} label="Next page" onClick={narrow.next} disabled={page === issue.pages.length - 1} size="h-6 w-6" />
          </span>
          {actions(true)}
        </div>
      </div>

      {reader && (
        <Reader
          issue={issue}
          spreads={spreads}
          spread={spread}
          setSpread={goSpread}
          single={reader.single}
          page={page}
          setPage={goPage}
          onClose={closeReader}
        />
      )}
    </div>
  );
}
