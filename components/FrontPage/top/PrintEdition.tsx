"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Download, Expand, X } from "lucide-react";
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

const arrowClass =
  "absolute top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-rule bg-bg-main/95 text-text-main shadow-sm transition-colors hover:border-accent hover:text-accent disabled:pointer-events-none disabled:opacity-0 focus-visible:outline-2 focus-visible:outline-accent";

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

/** Left of the front page: which issue this is. The actions live under the pages. */
function IssueCard({ issue, compact }: { issue: PrintIssue; compact: boolean }) {
  return (
    <div className="flex h-full flex-col justify-center bg-bg-main p-[10%]">
      <p className="font-meta text-[11px] font-semibold uppercase tracking-[0.1em] text-accent dark:text-[#d96b76]">Print edition</p>
      <p
        className={`mt-2 font-copy font-medium leading-[1.1] text-text-main ${
          compact ? "text-[20px]" : "text-[clamp(22px,2.4vw,30px)]"
        }`}
      >
        {longDate(issue.date)}
      </p>
      {issue.label && <p className="mt-1 font-meta text-[13px] text-text-muted">{issue.label}</p>}
    </div>
  );
}

/** Right of the last page */
function EndCard({ onRestart, compact }: { onRestart: () => void; compact: boolean }) {
  return (
    <div className="flex h-full flex-col items-start justify-center gap-3 bg-bg-main p-[10%]">
      <p className={`font-copy font-medium leading-[1.15] text-text-main ${compact ? "text-[20px]" : "text-[clamp(20px,2.2vw,28px)]"}`}>
        That&rsquo;s the issue.
      </p>
      <button
        type="button"
        // Not also a click on the page behind it
        onClick={(e) => {
          e.stopPropagation();
          onRestart();
        }}
        className="font-meta text-[13px] font-semibold text-accent underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-accent"
      >
        Back to the front page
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
        <button type="button" onClick={prev} disabled={at === 0} aria-label="Previous pages" className={`${arrowClass} left-2 border-white/30 bg-black/60 text-white`}>
          <ChevronLeft aria-hidden="true" className="h-6 w-6" />
        </button>
        <button type="button" onClick={next} disabled={at === count - 1} aria-label="Next pages" className={`${arrowClass} right-2 border-white/30 bg-black/60 text-white`}>
          <ChevronRight aria-hidden="true" className="h-6 w-6" />
        </button>
      </div>
    </div>
  );
}

const isPage = (side: Spread["left"] | undefined): side is PrintPage => !!side && typeof side === "object";

/**
 * `compact`: Layout I's middle column. The spread is inset 48px each side so
 * the arrows sit beside the pages (and the spread is shorter); smaller type
 * on the cards and under the pages.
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
    if (side === "info") return <IssueCard key={key} issue={issue} compact={compact} />;
    if (side === "end") return <EndCard key={key} compact={compact} onRestart={() => goSpread(0)} />;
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
  const footerClass = `flex items-center justify-between font-meta text-text-muted ${compact ? "mt-2 text-[12px]" : "mt-3 text-[13px]"}`;

  return (
    <div>
      {/* Tablets and computers: facing pages. Compact (Layout I's middle
          column) narrows them so the arrows sit beside the pages, not on them. */}
      <div ref={wideRef} tabIndex={-1} className="hidden outline-none md:block" aria-roledescription="print edition">
        <div className={`relative ${compact ? "px-12" : ""}`}>
          <div
            ref={wideBook}
            className="relative grid cursor-pointer touch-pan-y select-none grid-cols-2 border border-rule shadow-[0_1px_0_rgba(0,0,0,0.04),0_8px_24px_-12px_rgba(0,0,0,0.25)]"
            style={{ aspectRatio: `${(issue.pages[0].width * 2) / issue.pages[0].height}` }}
            onClick={(e) => turnOnClick(e, wide, true)}
            {...wide.gesture}
          >
            {half(shown.left, "l")}
            {half(shown.right, "r")}
            <canvas ref={wideCanvas} aria-hidden="true" className="pointer-events-none invisible absolute z-[5]" />
          </div>
          <button type="button" onClick={wide.prev} disabled={spread === 0} aria-label="Previous pages" className={`${arrowClass} ${compact ? "left-0" : "-left-5"}`}>
            <ChevronLeft aria-hidden="true" className="h-6 w-6" />
          </button>
          <button type="button" onClick={wide.next} disabled={spread === spreads.length - 1} aria-label="Next pages" className={`${arrowClass} ${compact ? "right-0" : "-right-5"}`}>
            <ChevronRight aria-hidden="true" className="h-6 w-6" />
          </button>
        </div>
        <div className={`${footerClass} ${compact ? "mx-12" : ""}`}>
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
        <button type="button" onClick={narrow.prev} disabled={page === 0} aria-label="Previous page" className={`${arrowClass} left-2`}>
          <ChevronLeft aria-hidden="true" className="h-6 w-6" />
        </button>
        <button type="button" onClick={narrow.next} disabled={page === issue.pages.length - 1} aria-label="Next page" className={`${arrowClass} right-2`}>
          <ChevronRight aria-hidden="true" className="h-6 w-6" />
        </button>
        <div className={footerClass}>
          <span aria-live="polite">
            Page {page + 1} of {issue.pages.length}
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
