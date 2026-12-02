"use client";

import React, { useState } from "react";
import { ArrowRight } from "lucide-react";
import { emailProblem } from "@/lib/newsletterEmail";

type State = { kind: "idle" | "sending" | "done" } | { kind: "error"; message: string };

/**
 * The newsletter waitlist form inside NewsletterSignup: posts the email to
 * /api/newsletter, which stores it until the newsletter launches. `onPhoto`
 * switches to white type for the box's photo.
 *
 * The address is checked before anything is sent (lib/newsletterEmail.ts,
 * the same check the API makes), with the problem said plainly under the
 * line; the browser's own bubble is off (`noValidate`) so every message
 * looks the same. Typing clears it. A sign-up sends `newsletter-joined` on
 * the box, which sets off the heading's rainbow (PolyWave).
 *
 * Spacing: the email line (`mt-1` plus the field's padding) and "You're on
 * the list" (`mt-3`) sit as far under the heading as "Coming soon" sits
 * above it, about 18px between the letters (2026-12-02).
 */
export default function NewsletterForm({ id, onPhoto }: { id: string; onPhoto: boolean }) {
  const [state, setState] = useState<State>({ kind: "idle" });
  const text = onPhoto ? "text-white" : "text-text-main";
  const invalid = state.kind === "error";

  if (state.kind === "done") {
    return (
      <p role="status" className={`mt-3 font-meta text-[14px] font-medium leading-[1.4] ${text}`}>
        You&rsquo;re on the list.
      </p>
    );
  }

  return (
    <form
      noValidate
      className="mt-1 flex w-full max-w-[360px] flex-col items-center [text-shadow:none]"
      onSubmit={async (e) => {
        e.preventDefault();
        const formEl = e.currentTarget;
        const form = new FormData(formEl);
        const email = String(form.get("email") ?? "");
        const problem = emailProblem(email);
        if (problem) {
          setState({ kind: "error", message: problem });
          formEl.querySelector<HTMLInputElement>('input[type="email"]')?.focus();
          return;
        }
        setState({ kind: "sending" });
        try {
          const res = await fetch("/api/newsletter", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, website: form.get("nl_check"), source: "homepage" }),
          });
          if (res.ok) {
            // Before the form goes: the heading listens on the box
            formEl.dispatchEvent(new CustomEvent("newsletter-joined", { bubbles: true }));
            return setState({ kind: "done" });
          }
          const body = (await res.json().catch(() => ({}))) as { error?: string };
          setState({ kind: "error", message: body.error || "Something went wrong. Please try again." });
        } catch {
          setState({ kind: "error", message: "Couldn't connect. Please try again." });
        }
      }}
    >
      {/* Honeypot: hidden from people and screen readers; bots fill it in.
          Named so no browser autofill or password manager recognises it:
          a field called "website" can be filled for a real reader, whose
          sign-up the API would then quietly drop. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor={`${id}-nl-check`}>Leave this empty</label>
        <input id={`${id}-nl-check`} name="nl_check" type="text" tabIndex={-1} autoComplete="off" data-1p-ignore data-lpignore="true" data-bwignore />
      </div>
      {/* One ruled line, no boxes: the email on a hairline, "Notify me →" at
          its end in small capitals. Focus draws the line heavier (a shadow
          under it, so nothing shifts). */}
      <div
        className={`flex w-full items-baseline gap-3 border-b transition-[border-color,box-shadow] duration-200 motion-reduce:transition-none ${
          onPhoto
            ? "border-white/60 focus-within:border-white focus-within:shadow-[0_1px_0_0_white]"
            : "border-text-main/40 focus-within:border-text-main focus-within:shadow-[0_1px_0_0_var(--color-text-main)]"
        }`}
      >
        <label htmlFor={`${id}-email`} className="sr-only">
          Email address
        </label>
        <input
          id={`${id}-email`}
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="Your email"
          aria-invalid={invalid || undefined}
          aria-describedby={invalid ? `${id}-error` : undefined}
          onInput={() => {
            if (invalid) setState({ kind: "idle" });
          }}
          // Autofill would paint its own background over the photo: hold it off
          className={`min-w-0 flex-1 bg-transparent py-2 font-copy text-[18px] outline-none [transition:background-color_9999s_ease-out] ${
            onPhoto
              ? "text-white placeholder:text-white/55 autofill:[-webkit-text-fill-color:white]"
              : "text-text-main placeholder:text-text-muted"
          }`}
        />
        <button
          type="submit"
          disabled={state.kind === "sending"}
          className={`group/notify inline-flex shrink-0 items-center gap-1 py-2 font-meta text-[12px] font-bold uppercase tracking-[0.12em] transition-opacity disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 ${
            onPhoto ? "text-white focus-visible:outline-white" : "text-accent focus-visible:outline-accent dark:text-[#d96b76]"
          }`}
        >
          {state.kind === "sending" ? "Sending…" : "Notify me"}
          <ArrowRight
            aria-hidden="true"
            strokeWidth={2}
            className="h-3.5 w-3.5 transition-transform duration-200 group-hover/notify:translate-x-1 motion-reduce:transition-none"
          />
        </button>
      </div>
      {state.kind === "error" && (
        <p id={`${id}-error`} role="alert" className={`mt-2 font-meta text-[13px] font-medium ${text}`}>
          {state.message}
        </p>
      )}
    </form>
  );
}
