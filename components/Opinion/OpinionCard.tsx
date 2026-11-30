import { SUMMARY_CLASS } from "@/components/summaryClass";
import React from "react";
import Image from "next/image";
import TransitionLink from "@/components/TransitionLink";
import { getArticleUrl } from "@/utils/getArticleUrl";
import { opinionTypeLabels } from "./opinionTypeLabels";
import type { Article as ComponentArticle } from "@/components/FrontPage/types";
import { Byline } from "@/components/FrontPage/Byline";
import { shortDate } from "@/utils/articleDates";

/**
 * "Nov 14, 2026" on every card: an opinion piece answers a moment, and the page
 * keeps pieces for months, so readers need to know when each was written.
 * Editor's Choice and the author carousel are curated picks and stay undated.
 */
export const opinionDate = (article: ComponentArticle) => shortDate(article.publishedDate || article.isoDate);

/**
 * On computers (`balance`) the columns are squared off by BalanceColumns: the
 * card's photo may change shape between 16:9 and 4:5, at its focal point, and
 * its summary may be dropped from a column that's still far too long.
 */
const BALANCE_PHOTO = "1.7778,0.8";

/**
 * An opinion story: optionally its photo, then the opinion type in red, the
 * headline, byline with date, and summary. Used by /opinion's columns
 * (OpinionSectionPage) and the homepage's Opinion block (HomeOpinion).
 */
export default function OpinionCard({
  article,
  withImage = false,
  priority = false,
  balance = false,
  spacing = "mb-8",
  headlineClassName = "text-[25px] sm:text-[28px]",
}: {
  article: ComponentArticle;
  withImage?: boolean;
  priority?: boolean;
  balance?: boolean;
  spacing?: string;
  /** The headline's size; /opinion's cards are all one size, the homepage's lead is larger */
  headlineClassName?: string;
}) {
  const typeLabel =
    opinionTypeLabels[article.opinionType || "opinion"] || "Opinion";

  return (
    <TransitionLink
      href={getArticleUrl(article)}
      className={`group block ${spacing} break-inside-avoid`}
    >
      {withImage && article.image && (
        <div
          className="relative overflow-hidden mb-3 -mx-4 w-auto sm:mx-0 sm:w-full"
          style={{ aspectRatio: "3/2", ...(balance ? { height: "var(--balance-h, auto)" } : {}) }}
          {...(balance ? { "data-balance-flex": BALANCE_PHOTO } : {})}
          suppressHydrationWarning
        >
          <Image
            src={article.image}
            alt={article.imageTitle || ""}
            fill
            className="object-cover"
            style={article.imageFocus ? { objectPosition: article.imageFocus } : undefined}
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            priority={priority}
          />
        </div>
      )}
      {/* Opinion type — lighter weight, accent color, slightly bigger than byline */}
      <span className="font-meta text-[15px] font-medium uppercase tracking-[0.08em] text-accent dark:text-[#d96b76] block mb-1.5">
        {typeLabel}
      </span>
      {/* Title — largest, dominant */}
      <h3 className={`font-copy font-medium leading-[1.12] ${headlineClassName} text-text-main transition-colors`}>
        {article.richTitle || article.title}
      </h3>
      {/* Byline: muted "By", names in ink (red is the type label above) */}
      <Byline authors={article.authorLinks} date={opinionDate(article)} size="md" margin="mt-2" />
      {/* Summary: the site-wide summary style (components/summaryClass) */}
      {article.excerpt && (
        <p className={`mt-1 ${SUMMARY_CLASS} text-[15px] leading-[1.5] line-clamp-4`} {...(balance ? { "data-balance-trim": "" } : {})}>
          {article.excerpt}
        </p>
      )}
    </TransitionLink>
  );
}
