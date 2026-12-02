import React from "react";
import PhotoWindow from "@/components/PhotoWindow";
import { PITCH_POSITION_CLASSES, type PitchPhoto } from "@/lib/pitchPhoto";
import NewsletterForm from "./NewsletterForm";
import PolyWave from "./PolyWave";

/**
 * The newsletter's waitlist box, second in Layout I's left column (and
 * after the lead on phones and tablets). A window onto a photo pinned to the
 * screen, in the Get involved page's style (components/PhotoWindow): the
 * photo stays put while the page scrolls past. The photo and where it sits
 * on phones, tablets and computers are set in the Homepage Layout editor
 * (lib/homeNewsletter.ts); with none picked it's the Get involved page's
 * photo at that page's positions (lib/homeTopData.ts). White type on a dark
 * tint; without any photo, the same lines on the page's own background.
 * `data-newsletter-box` is how the editor's previews find the box.
 *
 * The newsletter hasn't launched, so the box says "Coming soon" and collects
 * a waitlist: NewsletterForm posts to /api/newsletter, which stores each
 * email in the `newsletter-signups` collection for export once an email
 * service is chosen (2026-12-01).
 *
 * `id` keeps the desktop and phone copies' ids apart (both are in the page,
 * one hidden by CSS).
 */
export default function NewsletterSignup({
  id = "home-newsletter",
  photo,
  className = "",
  slim = false,
}: {
  id?: string;
  photo?: PitchPhoto | null;
  className?: string;
  /** Phones: less padding above and below, so the box sits thinner between stories */
  slim?: boolean;
}) {
  const onPhoto = Boolean(photo);
  return (
    <section
      aria-labelledby={id}
      data-newsletter-box=""
      style={photo ? (photo.vars as React.CSSProperties) : undefined}
      className={`relative flex flex-col items-center justify-center text-center ${
        onPhoto ? `px-5 ${slim ? "py-5" : "py-8"} text-white` : ""
      } ${className}`}
    >
      {photo && (
        <>
          <PhotoWindow fill src={photo} alt="" maxZoom={photo.maxZoom} imageClassName={PITCH_POSITION_CLASSES}>
            <div aria-hidden="true" className="absolute inset-0 z-10 bg-black/50" />
          </PhotoWindow>
          {photo.credit && (
            <span className="absolute right-1.5 top-1.5 z-10 bg-black/55 px-1.5 py-0.5 font-meta text-[10px] leading-none tracking-[0.02em] text-white/90">
              {photo.credit}
            </span>
          )}
        </>
      )}
      <div className={`relative z-10 flex w-full flex-col items-center ${onPhoto ? "[text-shadow:0_1px_2px_rgb(0_0_0/0.45)]" : ""}`}>
        <p
          className={`font-meta text-[14px] font-semibold uppercase tracking-[0.12em] ${
            onPhoto ? "text-white" : "text-accent dark:text-[#d96b76]"
          }`}
        >
          Coming soon
        </p>
        {/* While the reader types, "The Poly" waves red (PolyWave); screen
            readers get the plain words */}
        <h2
          id={id}
          aria-label="The Poly newsletter"
          className={`mt-2 text-balance font-copy text-[24px] leading-[1.2] ${onPhoto ? "text-white" : "text-text-main"}`}
        >
          <PolyWave onPhoto={onPhoto} />
        </h2>
        <NewsletterForm id={id} onPhoto={onPhoto} />
      </div>
    </section>
  );
}
