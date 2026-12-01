"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { flushSync } from "react-dom";
import { progressForEdge, type CurlShape } from "@/lib/pageCurlMath";
import type { CurlMode, PageCurl } from "./pageCurl";

/**
 * Page turns for the print edition viewer: arrows, keys and dragging a
 * page by hand all turn it with the WebGL curl in `./pageCurl`.
 *
 * The viewer keeps showing plain images. While position `a` turns to
 * `a + 1` (or back), `pair` is `a` and the viewer shows what lies beneath
 * the turning sheet; the canvas draws the sheet over it. The canvas only
 * hides once the images that replace the sheet have decoded, so a turn
 * never flashes.
 *
 * Without WebGL, with reduced motion, or before a page's image has loaded,
 * the pages change at once as they did before.
 */

export type TurnFaces = {
  /** The page that turns, as it lies before the turn */
  front: string;
  /** Its other side, or null for plain paper */
  back: string | null;
  /** Images shown beneath it during the turn, loaded ahead of time */
  under: string[];
};

type Options = {
  mode: CurlMode;
  /** Positions: spreads, or single pages */
  count: number;
  index: number;
  setIndex: (n: number) => void;
  /** The sheet that turns between position `a` and `a + 1`, or null to change without a turn */
  faces: (a: number) => TurnFaces | null;
  book: RefObject<HTMLElement | null>;
  canvas: RefObject<HTMLCanvasElement | null>;
};

type Drag = {
  id: number;
  x0: number;
  y0: number;
  rect: DOMRect;
  side: "left" | "right";
  /** Turning by hand: which way, and the pair */
  dir: 1 | -1 | 0;
  a: number;
  shape: CurlShape;
  /** The pages weren't ready: change without a turn on release */
  instant: boolean;
  samples: { x: number; t: number }[];
};

const AUTO_SHAPE = { k: 0.55, tilt: 0.08 };
const DRAG_START = 8;
const FLICK = 0.35; // px per ms

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const easeOut = (t: number) => 1 - (1 - t) ** 3;
const easeIn = (t: number) => t * t * t;
const linear = (t: number) => t;

/**
 * Rewind: ms per sheet at full speed. The first sheet eases in over three
 * of these and the last eases out over three, which keeps the speed even
 * where one sheet hands over to the next (a cubic ease is 3x as fast at its
 * fast end). About 1.5s in all for a 12-page issue.
 */
const REWIND_BUDGET_MS = 1500;
const rewindStep = (sheets: number) => Math.min(180, Math.max(110, REWIND_BUDGET_MS / (sheets + 4)));
/** Longest the rewind waits for pages to load before jumping instead */
const REWIND_LOAD_MS = 1500;

function decodeImage(url: string) {
  const img = new Image();
  img.src = url;
  return img.decode().catch(() => undefined);
}

/** Waits until the images in `el` have decoded (or half a second), then a frame */
async function imagesSettled(el: HTMLElement) {
  const decoded = Promise.all(Array.from(el.querySelectorAll("img"), (img) => img.decode().catch(() => undefined)));
  await Promise.race([decoded, new Promise((r) => setTimeout(r, 500))]);
  await new Promise((r) => requestAnimationFrame(r));
}

function preloadImage(url: string) {
  const img = new Image();
  img.src = url;
}

export function usePageTurn(options: Options) {
  const { mode, book, canvas } = options;
  const [pair, setPair] = useState<number | null>(null);
  const live = useRef(options);
  const engine = useRef<PageCurl | null>(null);
  const busy = useRef(false);
  const queued = useRef(0);
  const drag = useRef<Drag | null>(null);
  const suppressClick = useRef(false);
  const frame = useRef(0);
  const epoch = useRef(0);
  const current = useRef<{ p: number; shape: CurlShape } | null>(null);

  useLayoutEffect(() => {
    live.current = options;
  });

  const preload = useCallback(() => {
    const e = engine.current;
    if (!e) return;
    const { index, faces } = live.current;
    for (const a of [index, index - 1, index + 1]) {
      const f = a >= 0 ? faces(a) : null;
      if (!f) continue;
      e.load(f.front).catch(() => undefined);
      if (f.back) e.load(f.back).catch(() => undefined);
      f.under.forEach(preloadImage);
    }
  }, []);

  // Set up the curl once the viewer is near the screen (a hidden viewer never is)
  useEffect(() => {
    const el = book.current;
    const cv = canvas.current;
    if (!el || !cv) return;
    let cancelled = false;
    let resize: ResizeObserver | null = null;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        io.disconnect();
        import("./pageCurl")
          .then(({ PageCurl }) => {
            if (cancelled) return;
            let curl: PageCurl;
            try {
              curl = new PageCurl(cv);
            } catch {
              return; // no WebGL: pages change without a turn
            }
            engine.current = curl;
            const size = () => {
              curl.fit(el, mode);
              if (current.current) curl.render(current.current.p, current.current.shape);
            };
            size();
            resize = new ResizeObserver(size);
            resize.observe(el);
            preload();
          })
          .catch(() => undefined);
      },
      { rootMargin: "400px 0px" },
    );
    io.observe(el);
    return () => {
      cancelled = true;
      io.disconnect();
      resize?.disconnect();
      cancelAnimationFrame(frame.current);
      engine.current?.dispose();
      engine.current = null;
    };
  }, [book, canvas, mode, preload]);

  useEffect(() => {
    preload();
  }, [options.index, preload]);

  /** True when the sheet between `a` and `a + 1` can be drawn now */
  const canTurn = useCallback((a: number) => {
    const e = engine.current;
    const f = live.current.faces(a);
    if (!e || !f) return false;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
    if (!e.has(f.front) || (f.back && !e.has(f.back))) {
      e.load(f.front).catch(() => undefined);
      if (f.back) e.load(f.back).catch(() => undefined);
      return false;
    }
    return true;
  }, []);

  const draw = useCallback((p: number, shape: CurlShape) => {
    current.current = { p, shape };
    engine.current?.render(p, shape);
  }, []);

  /** Puts the sheet on the canvas, then shows what lies beneath it */
  const begin = useCallback(
    (a: number, p: number, shape: CurlShape) => {
      const f = live.current.faces(a)!;
      epoch.current++;
      // The book may have moved by a fraction of a pixel since the last fit
      if (book.current) engine.current!.fit(book.current, mode);
      engine.current!.setSheet(f.front, f.back);
      if (canvas.current) canvas.current.style.visibility = "visible";
      draw(p, shape);
      flushSync(() => setPair(a));
    },
    [book, canvas, draw, mode],
  );

  const animate = useCallback(
    (from: number, to: number, ms: number, ease: (t: number) => number, shape: CurlShape) =>
      new Promise<void>((resolve) => {
        const start = performance.now();
        const step = (now: number) => {
          const t = Math.min(1, (now - start) / ms);
          draw(from + (to - from) * ease(t), shape);
          if (t < 1) frame.current = requestAnimationFrame(step);
          else resolve();
        };
        frame.current = requestAnimationFrame(step);
      }),
    [draw],
  );

  /** Settles on position `to`, then clears the canvas once the images beneath are ready */
  const finish = useCallback(
    async (to: number) => {
      flushSync(() => {
        if (to !== live.current.index) live.current.setIndex(to);
        setPair(null);
      });
      const mine = ++epoch.current;
      if (book.current) await imagesSettled(book.current);
      if (mine !== epoch.current) return; // another turn has the canvas
      current.current = null;
      engine.current?.clear();
      if (canvas.current) canvas.current.style.visibility = "hidden";
    },
    [book, canvas],
  );

  const run = useCallback(
    async (dir: 1 | -1, fast: boolean): Promise<void> => {
      const { index, count, setIndex } = live.current;
      const a = dir > 0 ? index : index - 1;
      if (a < 0 || a + 1 >= count) {
        queued.current = 0;
        return;
      }
      if (!canTurn(a)) {
        setIndex(index + dir);
        return;
      }
      busy.current = true;
      const shape = { ...AUTO_SHAPE, tilt: AUTO_SHAPE.tilt * dir };
      const from = dir > 0 ? 0 : 1;
      begin(a, from, shape);
      await animate(from, 1 - from, fast ? 340 : mode === "spread" ? 760 : 600, easeInOut, shape);
      await finish(dir > 0 ? a + 1 : a);
      busy.current = false;
      if (queued.current !== 0) {
        const d = queued.current > 0 ? 1 : -1;
        queued.current -= d;
        await run(d, true);
      }
    },
    [animate, begin, canTurn, finish, mode],
  );

  const request = useCallback(
    (dir: 1 | -1) => {
      if (drag.current?.dir) return;
      if (busy.current) {
        queued.current = Math.max(-3, Math.min(3, queued.current + dir));
        return;
      }
      void run(dir, false);
    },
    [run],
  );

  const next = useCallback(() => request(1), [request]);
  const prev = useCallback(() => request(-1), [request]);

  /**
   * Back to position 0 by turning every sheet back in one run, as if
   * riffling the paper back to its front. The sheets hand over without a
   * stop: the first eases in, the middle ones turn at an even speed, the
   * last eases out (rewindStep). Every sheet and the pages beneath them load
   * first, so no turn waits mid-run; if they can't (no WebGL, reduced
   * motion, a page that won't load in time), it jumps there at once.
   */
  const rewind = useCallback(async () => {
    if (busy.current || drag.current) return;
    const { index, setIndex, faces } = live.current;
    if (index <= 0) return;
    const e = engine.current;
    const sheets = Array.from({ length: index }, (_, i) => index - 1 - i);
    const jump = () => setIndex(0);
    if (!e || window.matchMedia("(prefers-reduced-motion: reduce)").matches || sheets.some((a) => !faces(a))) return jump();

    busy.current = true;
    queued.current = 0;
    const loads = sheets.flatMap((a) => {
      const f = faces(a)!;
      return [e.load(f.front), f.back ? e.load(f.back) : null, ...f.under.map(decodeImage)];
    });
    const ready = await Promise.race([
      Promise.all(loads).then(() => true, () => false),
      new Promise<boolean>((r) => setTimeout(() => r(false), REWIND_LOAD_MS)),
    ]);
    if (!ready || engine.current !== e) {
      busy.current = false;
      return jump();
    }

    const step = rewindStep(sheets.length);
    const shape = { ...AUTO_SHAPE, tilt: -AUTO_SHAPE.tilt };
    for (let i = 0; i < sheets.length; i++) {
      const only = sheets.length === 1;
      const first = i === 0;
      const last = i === sheets.length - 1;
      const ease = only ? easeInOut : first ? easeIn : last ? easeOut : linear;
      const ms = only ? 760 : first || last ? step * 3 : step;
      begin(sheets[i], 1, shape);
      await animate(1, 0, ms, ease, shape);
    }
    await finish(0);
    // Turns asked for mid-rewind (keys, clicks) are dropped, not played after it
    queued.current = 0;
    busy.current = false;
  }, [animate, begin, finish]);

  const onPointerDown = useCallback((e: React.PointerEvent<HTMLElement>) => {
    suppressClick.current = false;
    if (busy.current || !e.isPrimary || e.button !== 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    drag.current = {
      id: e.pointerId,
      x0: e.clientX,
      y0: e.clientY,
      rect,
      side: e.clientX - rect.left > rect.width / 2 ? "right" : "left",
      dir: 0,
      a: 0,
      shape: AUTO_SHAPE,
      instant: false,
      samples: [],
    };
  }, []);

  const onPointerMove = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      const d = drag.current;
      if (!d || e.pointerId !== d.id) return;
      const dx = e.clientX - d.x0;
      const dy = e.clientY - d.y0;
      if (!d.dir && !d.instant) {
        if (Math.abs(dx) < DRAG_START || Math.abs(dx) < Math.abs(dy)) {
          if (Math.abs(dy) > DRAG_START * 1.5) drag.current = null; // scrolling
          return;
        }
        const dir: 1 | -1 = dx < 0 ? 1 : -1;
        const { index, count } = live.current;
        const a = dir > 0 ? index : index - 1;
        // On facing pages, the right page turns forward and the left one back
        if (a < 0 || a + 1 >= count || (mode === "spread" && (dir > 0) !== (d.side === "right"))) {
          drag.current = null;
          return;
        }
        suppressClick.current = true;
        if (!canTurn(a)) {
          d.instant = true;
          d.dir = dir;
          return;
        }
        const v = Math.min(1, Math.max(0, (e.clientY - d.rect.top) / d.rect.height));
        d.dir = dir;
        d.a = a;
        // Held near a corner, that corner leads
        d.shape = { k: 0.6, tilt: (v - 0.5) * 0.3 * dir };
        e.currentTarget.setPointerCapture(e.pointerId);
        busy.current = true;
        begin(a, dir > 0 ? 0 : 1, d.shape);
      }
      if (d.instant) return;
      const pageW = mode === "spread" ? d.rect.width / 2 : d.rect.width;
      // A single page has no left page to land on, so it turns for a shorter pull
      const reach = mode === "spread" ? 1 : 1.5;
      const edge = (d.dir > 0 ? 1 : -1) + (reach * dx) / pageW;
      draw(progressForEdge(edge, d.shape), d.shape);
      d.samples.push({ x: e.clientX, t: e.timeStamp });
      if (d.samples.length > 6) d.samples.shift();
    },
    [begin, canTurn, draw, mode],
  );

  const release = useCallback(
    async (e: React.PointerEvent<HTMLElement>, cancelled: boolean) => {
      const d = drag.current;
      if (!d || e.pointerId !== d.id) return;
      drag.current = null;
      if (!d.dir) return;
      if (d.instant) {
        if (!cancelled) live.current.setIndex(live.current.index + d.dir);
        return;
      }
      const first = d.samples[0];
      const last = d.samples[d.samples.length - 1];
      const vx = first && last && last.t > first.t ? (last.x - first.x) / (last.t - first.t) : 0;
      const p = current.current?.p ?? (d.dir > 0 ? 0 : 1);
      const forward = d.dir > 0;
      const threshold = mode === "spread" ? 0.5 : 0.3;
      // Past halfway it turns; a flick either way wins
      let complete = forward ? p > threshold : p < 1 - threshold;
      if (!cancelled && Math.abs(vx) > FLICK) complete = forward ? vx < 0 : vx > 0;
      const target = forward === complete ? 1 : 0;
      await animate(p, target, Math.max(180, 560 * Math.abs(target - p)), easeOut, d.shape);
      await finish(target === 1 ? d.a + 1 : d.a);
      busy.current = false;
    },
    [animate, finish, mode],
  );

  const onPointerUp = useCallback((e: React.PointerEvent<HTMLElement>) => void release(e, false), [release]);
  const onPointerCancel = useCallback((e: React.PointerEvent<HTMLElement>) => void release(e, true), [release]);

  /** A drag isn't a click on the page */
  const onClickCapture = useCallback((e: React.MouseEvent) => {
    if (!suppressClick.current) return;
    suppressClick.current = false;
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const onDragStart = useCallback((e: React.DragEvent) => e.preventDefault(), []);

  return {
    pair,
    next,
    prev,
    rewind,
    gesture: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel, onClickCapture, onDragStart },
  };
}
