import { BAR_SLIDE_EASING, BAR_SLIDE_MS } from "./slidingBar";

/**
 * Switching sections from the header (the section links, the logo, the
 * phone menu) slides the page under the header sideways, the way the Sports
 * standings swap sports: the old page leaves one side as the new one comes in
 * from the other. The header itself stays put (its red bar does its own
 * slide). Order, left to right: the front page, then the sections as the
 * header lists them, so News → Sports moves left and Sports → News right.
 *
 * Built on View Transitions: the browser keeps a picture of the old page,
 * lays the new one out underneath and slides the two, so nothing is copied
 * and the new page's work (fetching, balancing columns) is the same as
 * without the slide. It starts once the new page is ready (the old one stays
 * up until then, as it always has). No slide for the back button (phones
 * already animate it), reduced motion, or browsers without View Transitions.
 * Styles: "Section swipe" in globals.css.
 */

const ORDER = ["/", "/news", "/features", "/opinion", "/sports"];

/**
 * Longest the old page waits for the new one. While it waits, the browser
 * holds the old page's picture (it doesn't scroll or react to hover), so a
 * slower page gets no slide: the old page comes back to life and the new one
 * replaces it when it's ready, as without the slide. Under Chrome's own limit
 * of about 4 s, past which it abandons the transition itself.
 */
const WAIT_MS = 3500;

/** Where `path` sits in ORDER: the front page, or the section it's in (its front or any page under it); -1 elsewhere */
export function sectionIndexOf(path: string): number {
  if (path === "/") return 0;
  for (let i = 1; i < ORDER.length; i++) {
    if (path === ORDER[i] || path.startsWith(`${ORDER[i]}/`)) return i;
  }
  return -1;
}

/** 1: the new page comes in from the right; -1: from the left; 0: no slide */
export function swipeDirection(currentPath: string, href: string): 1 | -1 | 0 {
  const from = sectionIndexOf(currentPath);
  const to = ORDER.indexOf(href);
  if (from < 0 || to < 0 || from === to) return 0;
  return to > from ? 1 : -1;
}

let arrival: { href: string; done: () => void } | null = null;

/**
 * Navigates to `href` with the slide when it's a section switch the browser
 * can animate; returns false (having done nothing) otherwise, for the caller
 * to navigate as usual.
 */
export function navigateWithSectionSwipe(currentPath: string, href: string, navigate: (href: string) => void): boolean {
  const dir = swipeDirection(currentPath, href);
  if (
    dir === 0 ||
    typeof document.startViewTransition !== "function" ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    return false;
  }
  const root = document.documentElement;
  root.style.setProperty("--section-swipe-dir", String(dir));
  root.style.setProperty("--section-swipe-ms", `${BAR_SLIDE_MS}ms`);
  root.style.setProperty("--section-swipe-easing", BAR_SLIDE_EASING);
  root.classList.add("section-swiping");
  arrival?.done();
  let late = false;
  const transition = document.startViewTransition(
    () =>
      new Promise<void>((resolve) => {
        const timer = window.setTimeout(() => {
          late = true;
          done();
        }, WAIT_MS);
        const done = () => {
          window.clearTimeout(timer);
          if (arrival?.done === done) arrival = null;
          resolve();
        };
        arrival = { href, done };
        navigate(href);
      }),
  );
  transition.updateCallbackDone.then(() => {
    if (late) transition.skipTransition();
  });
  // Skipped or abandoned transitions reject these; nothing to do about it
  transition.ready.catch(() => {});
  transition.finished.catch(() => {}).finally(() => root.classList.remove("section-swiping"));
  return true;
}

/** Called once a new page has rendered (layout effect on the pathname): lets a waiting slide start */
export function sectionSwipeArrived(pathname: string) {
  if (arrival && arrival.href === pathname) arrival.done();
}
