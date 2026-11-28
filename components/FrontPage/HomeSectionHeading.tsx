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
}: {
  /** For the section's aria-labelledby */
  id: string;
  title: string;
  href: string;
}) {
  return (
    <h2 id={id} className="mb-5 border-b-[3px] border-accent md:mb-6">
      <TransitionLink
        href={href}
        className="group flex items-end justify-between gap-4 pb-2.5 text-text-main transition-colors hover:text-accent"
      >
        <span className="font-copy text-[34px] font-medium leading-[0.95] tracking-[-0.01em] md:text-[40px]">
          {title}
        </span>
        <span
          aria-hidden="true"
          className="mb-1 font-meta text-[22px] leading-none transition-transform duration-200 group-hover:translate-x-1"
        >
          &rsaquo;
        </span>
      </TransitionLink>
    </h2>
  );
}
