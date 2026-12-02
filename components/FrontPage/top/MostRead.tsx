import React from "react";
import TransitionLink from "@/components/TransitionLink";
import { getArticleUrl } from "@/utils/getArticleUrl";
import type { Article } from "../types";
import { Kicker } from "./TopStory";

/**
 * Most Read: the top's rail in every layout. Numbered serif headlines with
 * their kicker, no photos, no dates (rules in lib/mostRead.ts). `compact`
 * (Layout I's right column, under two photo stories): smaller numbers and
 * headlines, grey numbers centred on their row, no kickers, tighter rows.
 */
export default function MostRead({
  articles,
  id,
  className = "",
  compact = false,
}: {
  articles: Article[];
  id: string;
  className?: string;
  compact?: boolean;
}) {
  if (articles.length === 0) return null;
  return (
    <section aria-labelledby={id} className={className}>
      <h2
        id={id}
        className={`border-accent font-meta font-semibold uppercase tracking-[0.1em] text-text-main ${
          compact ? "border-b-2 pb-1 text-[12px] max-md:text-[13px]" : "border-b-[3px] pb-1.5 text-[13px]"
        }`}
      >
        Most Read
      </h2>
      <ol className={compact ? "mt-0.5" : "mt-1"}>
        {articles.map((article, i) => (
          <li key={article.id} className="border-b border-rule last:border-b-0">
            <TransitionLink
              href={getArticleUrl(article)}
              className={`group flex focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2 ${
                compact ? "items-center gap-2.5 py-2" : "items-baseline gap-3 py-3"
              }`}
            >
              <span
                aria-hidden="true"
                // Compact: grey numbers, so the list sits quietly under the photo stories
                className={`shrink-0 font-copy font-medium leading-none ${
                  compact ? "w-4 text-[20px] text-text-muted max-md:w-6 max-md:text-[24px]" : "w-6 text-[30px] text-accent dark:text-[#d96b76]"
                }`}
              >
                {i + 1}
              </span>
              <span className="min-w-0">
                {!compact && <Kicker article={article} className="text-[11px]" />}
                <span
                  className={`block font-copy font-medium text-text-main transition-colors group-hover:text-accent ${
                    compact ? "text-[15px] leading-[1.22] max-md:text-[19px] max-md:leading-[1.2]" : "mt-0.5 text-[17px] leading-[1.2]"
                  }`}
                >
                  {article.richTitle || article.title}
                </span>
              </span>
            </TransitionLink>
          </li>
        ))}
      </ol>
    </section>
  );
}
