"use client";

import React, { useEffect, useRef } from "react";

/**
 * "The Poly newsletter", the newsletter box's heading, letter by letter
 * (components/FrontPage/top/NewsletterSignup.tsx).
 *
 * Typing: a wave head sweeps across "The Poly", left to right then right to
 * left, over and over. Letters near it rise in a smooth bump; each turns red
 * as the head passes over it. When the reader stops (the field loses focus,
 * the page scrolls, or the field is emptied), the same head carries on from
 * where it is, now turning each letter it passes back to the heading's
 * colour, and stops once every letter is back and settled. Typing again
 * turns it red from wherever it is. The head rests a moment at each end
 * before it turns back. The red is the kickers' (the site accent).
 *
 * Signed up (NewsletterForm sends `newsletter-joined` on the box): one
 * bigger, faster wave runs left to right through the whole heading, and
 * each letter it lifts takes its colour of a rainbow that then keeps
 * slowly flowing (globals.css, poly-rainbow) until the page is left or
 * reloaded. A small quirk for the reader who signs up.
 *
 * Driven by requestAnimationFrame, only while moving. Reduced motion: no
 * rise and no flow; the letters are red while the reader types, the
 * heading's colour otherwise, and a still rainbow once signed up. Screen
 * readers get the heading's aria-label, not these letters.
 */

const WORDS = ["The", "Poly", "newsletter"];
const ALL = WORDS.join("").length;
/** The typing wave runs through "The Poly" only */
const TYPED = WORDS[0].length + WORDS[1].length;
/** Letters per second the head moves */
const SPEED = 11;
const SPLASH_SPEED = 16;
/** How far either side of the head a letter is lifted, in letters */
const REACH = 1.5;
/** The head turns round this far past the last letter, so the end letters fully rise and settle */
const TURN = REACH;
/** A letter changes colour once the head is this close */
const PASS = 0.35;
const LIFT_EM = 0.2;
const SPLASH_LIFT_EM = 0.3;
/** The kickers' red: the site accent (#D6001C; dark mode #d96b76) */
const RED = "var(--color-accent)";
/** The head rests this long at each end before turning back */
const END_PAUSE_MS = 220;
/** Scrolling further than this since the last keystroke counts as leaving off (small jumps, such as a phone keeping the field in view, don't) */
const SCROLL_SLACK_PX = 24;

type Mode = "idle" | "in" | "out" | "splash" | "joined";

export default function PolyWave({ onPhoto }: { onPhoto: boolean }) {
  const root = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = root.current;
    const box = el?.closest<HTMLElement>("[data-newsletter-box]");
    if (!el || !box) return;
    const letters = Array.from(el.querySelectorAll<HTMLElement>("[data-poly-letter]"));
    const red = letters.map(() => false);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let mode: Mode = "idle";
    let head = -TURN;
    let dir: 1 | -1 = 1;
    let last = 0;
    let frame = 0;
    let visible = true;
    let resting = 0;
    /** Scrolled since the last keystroke: fades out until the reader types again */
    let scrolled = false;
    let anchorY = window.scrollY;

    const field = () => box.querySelector<HTMLInputElement>('input[type="email"]');
    const typing = () => {
      const input = field();
      return Boolean(input && input.value && document.activeElement === input && visible && !scrolled);
    };
    const paint = (i: number, lift: number, liftEm = LIFT_EM) => {
      letters[i].style.transform = lift > 0.001 ? `translateY(${(-liftEm * lift).toFixed(4)}em)` : "";
      // A rainbow letter takes its colour from globals.css
      letters[i].style.color = red[i] && !letters[i].hasAttribute("data-poly-rainbow") ? RED : "";
    };
    const bump = (d: number) => (d < REACH ? 0.5 * (1 + Math.cos((Math.PI * d) / REACH)) : 0);
    const toRainbow = (i: number) => {
      red[i] = false;
      letters[i].setAttribute("data-poly-rainbow", "");
    };

    const splashTick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      head += SPLASH_SPEED * dt;
      letters.forEach((_, i) => {
        const d = Math.abs(head - i);
        if (d < PASS || head > i) toRainbow(i);
        paint(i, bump(d), SPLASH_LIFT_EM);
      });
      if (head < ALL - 1 + TURN) {
        frame = requestAnimationFrame(splashTick);
        return;
      }
      letters.forEach((_, i) => paint(i, 0));
      mode = "joined";
      frame = 0;
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (typing()) mode = "in";
      else if (mode === "in") mode = "out";

      // At each end the head rests a moment before turning back
      if (now >= resting) {
        head += dir * SPEED * dt;
        if (head > TYPED - 1 + TURN) { head = TYPED - 1 + TURN; dir = -1; resting = now + END_PAUSE_MS; }
        if (head < -TURN) { head = -TURN; dir = 1; resting = now + END_PAUSE_MS; }
      }

      let settled = true;
      for (let i = 0; i < TYPED; i++) {
        const d = Math.abs(head - i);
        if (d < PASS) red[i] = mode === "in";
        const lift = bump(d);
        if (red[i] || lift > 0.001) settled = false;
        paint(i, lift);
      }

      if (mode === "out" && settled) {
        mode = "idle";
        frame = 0;
        return;
      }
      frame = requestAnimationFrame(tick);
    };

    const update = () => {
      if (mode === "splash" || mode === "joined") return;
      if (reduced.matches) {
        cancelAnimationFrame(frame);
        frame = 0;
        mode = "idle";
        const on = typing();
        for (let i = 0; i < TYPED; i++) {
          red[i] = on;
          paint(i, 0);
        }
        return;
      }
      if (frame || !typing()) return;
      // From rest the head starts just off the left end; mid-fade it carries on
      if (mode === "idle") {
        head = -TURN;
        dir = 1;
        resting = 0;
      }
      mode = "in";
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };

    // Signed up: the rainbow splash, then the rainbow stays
    const onJoined = () => {
      if (mode === "splash" || mode === "joined") return;
      cancelAnimationFrame(frame);
      el.setAttribute("data-joined", "");
      if (reduced.matches) {
        letters.forEach((_, i) => {
          toRainbow(i);
          paint(i, 0);
        });
        mode = "joined";
        frame = 0;
        return;
      }
      mode = "splash";
      head = -TURN;
      last = performance.now();
      frame = requestAnimationFrame(splashTick);
    };

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    io.observe(box);
    // Typing starts it (and undoes a scroll); focus restarts it if the reader
    // hasn't scrolled away since; leaving is noticed by the running loop
    const onInput = () => {
      scrolled = false;
      anchorY = window.scrollY;
      update();
    };
    const onScroll = () => {
      if (!scrolled && Math.abs(window.scrollY - anchorY) > SCROLL_SLACK_PX) {
        scrolled = true;
        update();
      }
    };
    box.addEventListener("input", onInput);
    window.addEventListener("scroll", onScroll, { passive: true });
    box.addEventListener("focusin", update);
    // Focus has moved by the next frame
    const onFocusOut = () => requestAnimationFrame(update);
    box.addEventListener("focusout", onFocusOut);
    box.addEventListener("newsletter-joined", onJoined);
    reduced.addEventListener("change", update);
    return () => {
      cancelAnimationFrame(frame);
      io.disconnect();
      box.removeEventListener("input", onInput);
      window.removeEventListener("scroll", onScroll);
      box.removeEventListener("focusin", update);
      box.removeEventListener("focusout", onFocusOut);
      box.removeEventListener("newsletter-joined", onJoined);
      reduced.removeEventListener("change", update);
    };
  }, []);

  const starts = WORDS.map((_, w) => WORDS.slice(0, w).join("").length);
  return (
    <span
      ref={root}
      aria-hidden="true"
      data-poly-root=""
      // The rainbow's lightness: bright on the photo's dark tint, deeper on the page
      style={{ "--poly-l": onPhoto ? "70%" : "48%" } as React.CSSProperties}
    >
      {WORDS.map((word, w) => (
        <React.Fragment key={word}>
          {w > 0 && " "}
          <span className="inline-block whitespace-nowrap">
            {Array.from(word).map((char, c) => (
              <span
                key={c}
                data-poly-letter=""
                style={{ "--i": starts[w] + c } as React.CSSProperties}
                className="inline-block transition-colors duration-150 motion-reduce:transition-none"
              >
                {char}
              </span>
            ))}
          </span>
        </React.Fragment>
      ))}
    </span>
  );
}
