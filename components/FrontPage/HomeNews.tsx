import React from "react";
import Image from "next/image";
import BalanceColumns from "@/components/BalanceColumns";
import TransitionLink from "@/components/TransitionLink";
import { SUMMARY_CLASS } from "@/components/summaryClass";
import { getArticleUrl } from "@/utils/getArticleUrl";
import NewsLead from "@/components/News/NewsLead";
import StudentGovColumn from "@/components/News/StudentGovColumn";
import { leadFrameStyles, newsBylineDate } from "@/components/News/newsLayout";
import { Byline } from "./Byline";
import type { Article as ComponentArticle } from "./types";
import type { HomeNewsContent } from "@/lib/homeNewsData";
import HomeSectionHeading from "./HomeSectionHeading";

/** How far the lead column's type may grow to meet the Student Government column (the lead's headline at half that) */
const LEAD_COLUMN_SCALE = "1,1.25";

/**
 * A story under the lead. From 640px up, a card like /news's: 3:2 photo,
 * headline, byline, summary. Phones list the three as rows (headline and
 * byline beside a small square photo, no summary) between thin rules, so
 * the block isn't four full-width photos deep.
 */
function NewsCard({ article }: { article: ComponentArticle }) {
  return (
    <TransitionLink
      href={getArticleUrl(article)}
      className="group block border-[var(--rule-color)] py-4 [&:not(:nth-child(2))]:border-t sm:border-t-0! sm:py-0"
    >
      <article className={article.image ? "grid grid-cols-[minmax(0,1fr)_96px] items-start gap-x-4 sm:block" : undefined}>
        {article.image && (
          <div className="relative order-2 aspect-square overflow-hidden sm:order-none sm:mb-3 sm:aspect-[3/2]">
            <Image
              src={article.image}
              alt={article.imageTitle || ""}
              fill
              className="object-cover"
              style={article.imageFocus ? { objectPosition: article.imageFocus } : undefined}
              sizes="(max-width: 639px) 96px, (max-width: 1280px) 33vw, 410px"
            />
          </div>
        )}
        <div className="order-1 min-w-0 sm:order-none">
          <h4 className="font-copy text-[20px] font-medium leading-[1.15] text-text-main transition-colors group-hover:text-accent sm:text-[clamp(22px,1.95vw,25px)] sm:leading-[1.12]">
            {article.richTitle || article.title}
          </h4>
          <Byline authors={article.authorLinks} date={newsBylineDate(article)} size="md" margin="mt-2" />
          {article.excerpt && (
            <p className={`mt-2 hidden ${SUMMARY_CLASS} text-[15px] leading-[1.45] line-clamp-4 sm:block`}>
              {article.excerpt}
            </p>
          )}
        </div>
      </article>
    </TransitionLink>
  );
}

/**
 * The homepage's News block, a small /news: the lead with its photo on the
 * left two thirds, the Senate and Executive Board boxes on the right, and a
 * row of three story cards under both. Stories come from lib/homeNews.ts
 * (newest first, editor pins for 14 days).
 *
 * On computers the lead and the Student Government column are squared off
 * to end together, as on /news (BalanceColumns): the lead photo's height
 * gives first, then the shorter column's type. Tablets run the lead full
 * width, then the cards, then the two boxes side by side; phones stack
 * everything.
 */
export default function HomeNews({ content }: { content: HomeNewsContent }) {
  const { lead, cards, boxes } = content;
  if (!lead && cards.length === 0) return null;
  const hasBoxes = boxes.length > 0;

  return (
    <section data-section="news" aria-labelledby="home-news-heading">
      <HomeSectionHeading id="home-news-heading" title="News" href="/news" />
      <BalanceColumns
        when="(min-width: 1024px)"
        className={`grid grid-cols-1 gap-y-8 ${hasBoxes ? "lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]" : ""}`}
      >
        {lead && (
          <div
            data-balance-col
            data-balance-art-first
            data-balance-scale={LEAD_COLUMN_SCALE}
            suppressHydrationWarning
            className={`flex flex-col lg:col-start-1 lg:row-start-1 ${
              hasBoxes ? "lg:border-r lg:border-[var(--rule-color)] lg:pr-[clamp(16px,2vw,24px)]" : ""
            }`}
          >
            <NewsLead
              article={lead}
              position="south"
              frames={leadFrameStyles(null, lead.id, lead.imageFocus)}
              belowFold
            />
          </div>
        )}
        {cards.length > 0 && (
          <div
            data-home-news-cards
            className={`border-t border-[var(--rule-color)] sm:grid sm:grid-cols-3 sm:gap-x-5 sm:pt-6 ${
              hasBoxes ? "lg:col-span-2 lg:row-start-2" : ""
            }`}
          >
            <h3 className="sr-only">More News</h3>
            {cards.map((article) => (
              <NewsCard key={article.id} article={article} />
            ))}
          </div>
        )}
        {hasBoxes && (
          <StudentGovColumn
            boxes={boxes}
            className="md:grid md:grid-cols-2 md:gap-x-8 lg:col-start-2 lg:row-start-1 lg:flex lg:pl-[clamp(16px,2vw,24px)]"
          />
        )}
      </BalanceColumns>
    </section>
  );
}
