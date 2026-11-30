"use client";

import React, { useState } from "react";

/**
 * Newsletter sign-up. PLACEHOLDER: nothing is sent or stored yet. Submitting
 * says the newsletter is coming; the form will post to the email service
 * once one is chosen.
 */
export default function NewsletterSignup() {
  const [done, setDone] = useState(false);
  return (
    <section aria-labelledby="home-newsletter">
      <h2 id="home-newsletter" className="font-copy text-[22px] font-medium leading-[1.15] text-text-main">
        The Poly in your inbox
      </h2>
      <p className="mt-1.5 font-meta text-[14px] leading-[1.5] text-text-muted">
        The week&rsquo;s top stories, every Friday.
      </p>
      {done ? (
        <p role="status" className="mt-3 font-meta text-[14px] font-medium text-text-main">
          Thanks! The newsletter is launching soon.
        </p>
      ) : (
        <form
          className="mt-3 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            setDone(true);
          }}
        >
          <label htmlFor="home-newsletter-email" className="sr-only">
            Email address
          </label>
          <input
            id="home-newsletter-email"
            type="email"
            required
            autoComplete="email"
            placeholder="you@rpi.edu"
            className="min-w-0 flex-1 border border-rule bg-bg-main px-3 py-2.5 font-meta text-[15px] text-text-main placeholder:text-text-muted focus:border-accent focus:outline-none"
          />
          <button
            type="submit"
            className="shrink-0 bg-accent px-4 py-2.5 font-meta text-[14px] font-semibold text-white transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            Sign up
          </button>
        </form>
      )}
    </section>
  );
}
