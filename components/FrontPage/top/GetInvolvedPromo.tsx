import React from "react";
import { ArrowRight } from "lucide-react";
import PhotoWindow from "@/components/PhotoWindow";
import GuidedScrollLink from "@/components/GuidedScrollLink";
import { PITCH_POSITION_CLASSES, type PitchPhoto } from "@/lib/pitchPhoto";

/**
 * A house ad for the Get involved page (/get-involved), in the homepage top
 * (2026-12-02): the foot of Layout I's right column, the foot of Layout II's
 * first third, and on phones (every layout) under the print edition, edge
 * to edge.
 *
 * The newsletter box's look, kept short: a window onto the Get involved
 * page's own photo, pinned to the screen (components/PhotoWindow), at that
 * page's positions (lib/homeTopData.ts), white type on a dark tint. The
 * Get involved page shows that one photo through several windows; this is
 * one more. The wording follows that page ("Come to a meeting"); it names
 * no meeting times, so it can't drift from the page's. The whole box is one
 * link, with no hover effect; it takes the reader to that page's "Come to a
 * meeting." heading (GuidedScrollLink).
 */
export default function GetInvolvedPromo({
  id,
  photo,
  className = "",
}: {
  id: string;
  photo: PitchPhoto;
  className?: string;
}) {
  return (
    // Opens Get involved at its top, which scrolls down to "Come to a meeting."
    // and waves it, as the masthead's Advertise and Submit links do (2026-12-02)
    <GuidedScrollLink
      href="/get-involved#join"
      target="join"
      aria-labelledby={id}
      style={photo.vars as React.CSSProperties}
      className={`relative flex flex-col items-center justify-center px-5 py-5 text-center text-white focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2 ${className}`}
    >
      <PhotoWindow fill src={photo} alt="" maxZoom={photo.maxZoom} imageClassName={PITCH_POSITION_CLASSES}>
        <div aria-hidden="true" className="absolute inset-0 z-10 bg-black/50" />
      </PhotoWindow>
      {photo.credit && (
        <span className="absolute right-1.5 top-1.5 z-10 bg-black/55 px-1.5 py-0.5 font-meta text-[10px] leading-none tracking-[0.02em] text-white/90">
          {photo.credit}
        </span>
      )}
      <div className="relative z-10 flex flex-col items-center [text-shadow:0_1px_2px_rgb(0_0_0/0.45)]">
        <p className="font-meta text-[14px] font-semibold uppercase tracking-[0.12em]">Get involved</p>
        <p id={id} className="mt-1.5 font-copy text-[24px] leading-[1.2]">
          Join The Poly
        </p>
        <span className="mt-2.5 inline-flex items-center gap-1.5 font-meta text-[13px] font-bold uppercase tracking-[0.08em]">
          Come to a meeting
          <ArrowRight aria-hidden="true" className="h-4 w-4" />
        </span>
      </div>
    </GuidedScrollLink>
  );
}
