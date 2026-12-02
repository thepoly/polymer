"use client";

import { useEffect, useRef } from "react";
import {
  clearGuidedScroll,
  guidedScrollDuration,
  holdInput,
  isGuidedScrollRequested,
  pinScroll,
  prefersReducedMotion,
  scrollWindowTo,
  waitForPageToSettle,
} from "@/lib/guidedScroll";

/** On a guided scroll: the longest to wait for the photo and fonts */
const MAX_SETTLE_MS = 2000;
/** Then how long the settled page shows its top before scrolling */
const PAUSE_AT_TOP_MS = 450;
/** On a plain `#hash` arrival: wait for the jump to the box */
const HASH_START_DELAY_MS = 400;
/** Where the box lands: this far down the window */
const LANDING_FROM_TOP = 0.3;
/** The reader always gets control back by now, whatever happens */
const MAX_HOLD_MS = 8000;
const LETTER_STAGGER_MS = 30;
const LETTER_MS = 650;

/**
 * A heading whose letters rise one after another, like a wave.
 *
 * Arriving from the scrolled masthead's Advertise or Submit link, or the
 * homepage's Get involved ad (a guided scroll, see
 * lib/guidedScroll.ts): the page opens at its top, scrolls itself down to the
 * box, waves, and ignores the reader's clicks and scrolling until the wave
 * ends. Arriving at `#<hash>` (a new tab, a shared link): the page jumps to
 * the box and waves. Reduced motion: no wave and no hold. Screen readers get
 * the plain text.
 */
export default function WaveHeading({
  text,
  hash,
  as: Tag = "h3",
  id,
  className,
}: {
  text: string;
  /** The id of the box around the heading, which links reach as #hash */
  hash: string;
  as?: "h2" | "h3";
  id?: string;
  className?: string;
}) {
  const ref = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const heading = ref.current;
    if (!heading) return;
    let cancelled = false;
    let startTimer: number | undefined;
    let releaseInput: (() => void) | undefined;
    let releasePin: (() => void) | undefined;
    const release = () => {
      releasePin?.();
      releasePin = undefined;
      releaseInput?.();
      releaseInput = undefined;
    };

    const wave = () => {
      const accent = getComputedStyle(heading).getPropertyValue("--color-accent").trim() || "#D6001C";
      const letters = heading.querySelectorAll<HTMLElement>("[data-wave-letter]");
      return Promise.all(
        Array.from(letters, (letter, i) =>
          letter.animate(
            [
              { transform: "translateY(0)" },
              { transform: "translateY(-0.28em)", color: accent, offset: 0.4 },
              { transform: "translateY(0)" },
            ],
            { duration: LETTER_MS, delay: i * LETTER_STAGGER_MS, easing: "ease-in-out" },
          ).finished,
        ),
      ).catch(() => {});
    };

    const guidedTour = async () => {
      clearGuidedScroll();
      await waitForPageToSettle(MAX_SETTLE_MS);
      if (cancelled) return;
      await new Promise((resolve) => window.setTimeout(resolve, PAUSE_AT_TOP_MS));
      if (cancelled) return;
      const box = heading.closest(`#${hash}`) ?? heading;
      const maxY = document.documentElement.scrollHeight - window.innerHeight;
      const y = Math.round(
        Math.min(maxY, Math.max(0, box.getBoundingClientRect().top + window.scrollY - window.innerHeight * LANDING_FROM_TOP)),
      );
      await scrollWindowTo(y, guidedScrollDuration(y - window.scrollY), () => cancelled);
      if (cancelled) return;
      releasePin = pinScroll(y);
      await wave();
      release();
    };

    if (isGuidedScrollRequested(hash)) {
      if (prefersReducedMotion()) {
        clearGuidedScroll();
        heading.closest(`#${hash}`)?.scrollIntoView({ block: "start" });
      } else {
        // Hold input from the moment the page opens, not just once it moves
        releaseInput = holdInput();
        // Deferred a tick so a dev-mode effect rerun cancels it cleanly
        startTimer = window.setTimeout(guidedTour, 0);
      }
    }
    const safety = window.setTimeout(release, MAX_HOLD_MS);

    const onHash = () => {
      if (window.location.hash !== `#${hash}` || prefersReducedMotion()) return;
      window.clearTimeout(startTimer);
      startTimer = window.setTimeout(wave, HASH_START_DELAY_MS);
    };
    if (!releaseInput) onHash();
    window.addEventListener("hashchange", onHash);

    return () => {
      cancelled = true;
      window.clearTimeout(startTimer);
      window.clearTimeout(safety);
      window.removeEventListener("hashchange", onHash);
      release();
    };
  }, [hash]);

  const words = text.split(" ");
  return (
    <Tag ref={ref} id={id} className={className} aria-label={text}>
      {words.map((word, w) => (
        // Each word stays together so the heading still wraps between words
        <span key={w} aria-hidden="true">
          <span className="inline-block whitespace-nowrap">
            {Array.from(word).map((char, c) => (
              <span key={c} data-wave-letter className="inline-block">
                {char}
              </span>
            ))}
          </span>
          {w < words.length - 1 ? " " : null}
        </span>
      ))}
    </Tag>
  );
}
