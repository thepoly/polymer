"use client";

import React, { useLayoutEffect, useRef, useSyncExternalStore } from "react";

/**
 * Tablets (768 to 1023px wide): the homepage top in the computer layout, laid
 * out at the width a 1024px window gives it and shrunk to fit with CSS
 * `zoom`, so an iPad sees the same arrangement, just smaller (2026-12-01
 * trial). From 1024px up nothing is zoomed.
 *
 * The zoom (`--top-zoom`) is the space available ÷ DESIGN_WIDTH. An inline
 * script sets it before the columns below it are balanced and painted; after
 * that, a ResizeObserver keeps it current.
 *
 * Inside the zoom, things that place a `position: fixed` photo or a canvas by
 * measurement opt out with UNZOOM (the newsletter box's photo, the print
 * edition), and BalanceColumns converts what it measures back to CSS px.
 */

/** The top's width on a 1024px window (1024 − 2 × 24px page padding) */
export const DESIGN_WIDTH = 976;

/** Undoes the tablet zoom for an element (effective zoom 1 again) */
export const UNZOOM = "md:max-lg:[zoom:calc(1/var(--top-zoom,1))]";
/** The same for every image inside an element */
export const UNZOOM_IMAGES = "[&_img]:md:max-lg:[zoom:calc(1/var(--top-zoom,1))]";

function setZoom(el: HTMLElement | null) {
  const parent = el?.parentElement;
  if (!el || !parent) return;
  const width = parent.getBoundingClientRect().width;
  if (width > 0) el.style.setProperty("--top-zoom", Math.min(1, width / DESIGN_WIDTH).toFixed(4));
}

const INLINE_SCRIPT = `(function(){var el=document.currentScript.parentElement;var p=el.parentElement;var w=p?p.getBoundingClientRect().width:0;if(w>0)el.style.setProperty("--top-zoom",Math.min(1,w/${DESIGN_WIDTH}).toFixed(4))})()`;

const noSubscription = () => () => {};

export default function TabletZoom({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  // True on the server and while hydrating (the inline script did the work)
  const fromServer = useSyncExternalStore(
    noSubscription,
    () => false,
    () => true,
  );

  useLayoutEffect(() => {
    const el = ref.current;
    const parent = el?.parentElement;
    if (!el || !parent) return;
    setZoom(el);
    const observer = new ResizeObserver(() => setZoom(el));
    observer.observe(parent);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      data-top-zoom
      suppressHydrationWarning
      // `--spacing` in px: Safari doesn't zoom rem lengths, and Tailwind's
      // spacing is rem (0.25rem = 4px at the 16px root), so without this
      // every gap and padding would stay full size there
      className="md:max-lg:w-[976px] md:max-lg:[zoom:var(--top-zoom,0.75)] md:max-lg:[--spacing:4px]"
    >
      {fromServer && <script dangerouslySetInnerHTML={{ __html: INLINE_SCRIPT }} />}
      {children}
    </div>
  );
}
