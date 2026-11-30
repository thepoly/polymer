import React from "react";
import BalanceColumns from "@/components/BalanceColumns";
import OpinionCard from "@/components/Opinion/OpinionCard";
import EditorsChoice from "@/components/Opinion/EditorsChoice";
import type { HomeOpinionContent } from "@/lib/homeOpinionData";
import HomeSectionHeading from "./HomeSectionHeading";

/**
 * The homepage's Opinion block (rules in lib/homeOpinion.ts): the newest
 * opinion story with a photo as the lead, the next two newest stories, and
 * Opinion's Choice, with /opinion's own cards.
 *
 * - Tablets and computers: two columns between a thin rule: the lead with its
 *   photo on the left (three fifths), the two stories and Opinion's Choice
 *   stacked on the right, ending on one line (BalanceColumns: the lead's
 *   photo changes height, 16:9 to 4:5, and summaries go from a column that
 *   still runs long).
 * - Phones: the lead, one story, then Opinion's Choice.
 */
export default function HomeOpinion({ content }: { content: HomeOpinionContent }) {
  const { lead, leadPhoto, stories, choice, choiceLabel, choiceStyle } = content;
  if (!lead) return null;
  const hasRight = stories.length > 0 || choice.length > 0;

  return (
    <section data-section="opinion" aria-labelledby="home-opinion-heading">
      <HomeSectionHeading id="home-opinion-heading" title="Opinion" href="/opinion" />
      <BalanceColumns
        when="(min-width: 768px)"
        className={`grid grid-cols-1 gap-y-8 ${hasRight ? "md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]" : ""}`}
      >
        <div data-balance-col data-balance-art-first suppressHydrationWarning className="flex flex-col">
          <OpinionCard
            article={lead}
            withImage={leadPhoto}
            balance
            spacing=""
            headlineClassName="text-[28px] sm:text-[34px] lg:text-[40px]"
          />
        </div>
        {hasRight && (
          <div
            data-balance-col
            suppressHydrationWarning
            className="flex flex-col gap-8 border-t border-[var(--rule-color)] pt-6 md:border-t-0 md:border-l md:pt-0 md:pl-[clamp(16px,2vw,24px)]"
          >
            {stories.map((article, i) => (
              // Phones show one story; tablets and computers both
              <div key={article.id} className={i > 0 ? "max-md:hidden" : undefined}>
                <OpinionCard article={article} balance spacing="" />
              </div>
            ))}
            {choice.length > 0 && <EditorsChoice articles={choice} label={choiceLabel} style={choiceStyle} flush />}
          </div>
        )}
      </BalanceColumns>
    </section>
  );
}
