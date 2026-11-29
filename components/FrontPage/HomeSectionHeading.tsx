import React from "react";
import TransitionLink from "@/components/TransitionLink";

/**
 * Heading over each section on the homepage (News, Sports, Features,
 * Opinion): the section's name in the serif, standing on a red bar, with a
 * chevron at the far end. The whole heading links to the section page.
 *
 * Same family as the Senate and Executive Board nameplates on /news, but
 * larger and a weight lighter, so a section heading outranks a box inside it.
 */
export default function HomeSectionHeading({
  id,
  title,
  href,
  flush = false,
}: {
  /** For the section's aria-labelledby */
  id: string;
  title: string;
  href: string;
  /** No space under the bar: something hangs from it (Sports' score strip) */
  flush?: boolean;
}) {
  return (
    // Phones: the bar runs edge to edge, past the page's 16px side padding,
    // like the lead photo under it; the text keeps its place
    <h2 id={id} className={`-mx-4 border-b-[3px] border-accent px-4 sm:mx-0 sm:px-0 ${flush ? "" : "mb-5 md:mb-6"}`}>
      <TransitionLink
        href={href}
        className="group flex items-end justify-between gap-4 pb-2.5 text-text-main transition-colors hover:text-accent"
      >
        <span className="font-copy text-[40px] font-medium leading-[0.95] tracking-[-0.01em] md:text-[48px] lg:text-[56px]">
          {title}
        </span>
        <span
          aria-hidden="true"
          className="mb-1 font-meta text-[24px] leading-none transition-transform duration-200 group-hover:translate-x-1 md:mb-1.5 md:text-[28px] lg:text-[32px]"
        >
          &rsaquo;
        </span>
      </TransitionLink>
    </h2>
  );
}
