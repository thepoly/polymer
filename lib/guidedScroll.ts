/**
 * A guided scroll: a link opens a page at its top, the page then scrolls
 * itself down to a spot and plays something there, and the reader's input is
 * held until it's done. Used by the scrolled masthead's Advertise link
 * and Submit links (components/ScrolledMasthead.tsx -> components/GetInvolved/WaveHeading.tsx)
 * and the homepage's Get involved ad (components/GuidedScrollLink.tsx).
 *
 * The request travels in sessionStorage rather than the URL, so the page
 * opens at the top instead of jumping to an anchor. It goes stale after a few
 * seconds, so a navigation that never happened can't start one later.
 */

const STORAGE_KEY = "poly:guided-scroll";
const REQUEST_TTL_MS = 10_000;

type GuidedScrollRequest = { target: string; at: number };

export function requestGuidedScroll(target: string) {
  try {
    const request: GuidedScrollRequest = { target, at: Date.now() };
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(request));
  } catch {
    // Storage blocked: the page just opens at the top
  }
}

/** Whether a link asked for a guided scroll to `target` in the last few seconds */
export function isGuidedScrollRequested(target: string, now = Date.now()) {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return false;
    const request = JSON.parse(raw) as Partial<GuidedScrollRequest>;
    return request.target === target && typeof request.at === "number" && now - request.at < REQUEST_TTL_MS;
  } catch {
    return false;
  }
}

export function clearGuidedScroll() {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Nothing to clear
  }
}

export function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Keys that scroll the page or press the focused control */
const BLOCKED_KEYS = new Set([" ", "PageUp", "PageDown", "Home", "End", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Enter", "Tab"]);
const BLOCKED_EVENTS = ["wheel", "touchstart", "touchmove", "mousedown", "pointerdown", "click", "auxclick", "keydown"] as const;

/**
 * Ignore clicks, taps, the wheel and scrolling keys until the returned
 * function is called. Browser shortcuts (reload, close tab) still work.
 */
export function holdInput(): () => void {
  const block = (event: Event) => {
    if (event instanceof KeyboardEvent && !BLOCKED_KEYS.has(event.key)) return;
    event.preventDefault();
    event.stopPropagation();
  };
  for (const type of BLOCKED_EVENTS) window.addEventListener(type, block, { capture: true, passive: false });
  return () => {
    for (const type of BLOCKED_EVENTS) window.removeEventListener(type, block, { capture: true });
  };
}

/** Keep the page at `y` (against scrollbar drags) until the returned function is called */
export function pinScroll(y: number): () => void {
  const hold = () => {
    if (Math.abs(window.scrollY - y) > 1) window.scrollTo({ top: y, behavior: "instant" });
  };
  window.addEventListener("scroll", hold);
  return () => window.removeEventListener("scroll", hold);
}

export function easeInOutCubic(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
}

/** Scroll time for a distance: slower for longer trips, within limits */
export function guidedScrollDuration(distance: number) {
  return Math.min(1600, Math.max(700, Math.abs(distance) * 0.5));
}

/**
 * Scroll the window to `y` over `duration` ms. Driven frame by frame (not
 * `behavior: "smooth"`) so it has a known end and holds its course against a
 * dragged scrollbar. Resolves early if `cancelled()` turns true.
 */
export function scrollWindowTo(y: number, duration: number, cancelled: () => boolean): Promise<void> {
  const from = window.scrollY;
  const start = performance.now();
  return new Promise((resolve) => {
    const step = (now: number) => {
      if (cancelled()) return resolve();
      const t = Math.min(1, (now - start) / duration);
      window.scrollTo({ top: from + (y - from) * easeInOutCubic(t), behavior: "instant" });
      if (t < 1) requestAnimationFrame(step);
      else resolve();
    };
    requestAnimationFrame(step);
  });
}

/**
 * Resolves once the page has settled: web fonts in, every eagerly loaded
 * image loaded (lazy ones below the fold reserve their space and load as the
 * scroll reaches them), and one painted frame after that. Gives up waiting
 * after `maxMs` so a slow image can't stall it.
 */
export function waitForPageToSettle(maxMs: number): Promise<void> {
  const images = Array.from(document.images).filter((img) => img.loading !== "lazy" && !img.complete);
  const loaded = Promise.all([
    document.fonts?.ready,
    ...images.map(
      (img) =>
        new Promise<void>((resolve) => {
          img.addEventListener("load", () => resolve(), { once: true });
          img.addEventListener("error", () => resolve(), { once: true });
        }),
    ),
  ]);
  const timeout = new Promise<void>((resolve) => window.setTimeout(resolve, maxMs));
  return Promise.race([loaded, timeout]).then(
    () => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))),
  );
}
