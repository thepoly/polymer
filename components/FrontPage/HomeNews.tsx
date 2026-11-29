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

/**
 * Height limits for the first story's photo while BalanceColumns levels the
 * three columns on computers (width ÷ height): 16:9 to 4:5, as on /opinion
 */
const STORY_PHOTO_FLEX = "1.7778,0.8";

/**
 * The lead photo's limits on computers: 16:9 to square. Taller than /news
 * allows (5:4), because the Student Government column here keeps its
 * summaries and on a small laptop runs long; the lead grows to meet it.
 */
const LEAD_PHOTO_FLEX = "1.7778,1";

/**
 * The first story, beside or under the lead. Phones and tablets: text only,
 * under the lead (the lead is the block's one photo there). Computers: the
 * middle column's top story, photo above, its height giving to level the
 * columns.
 */
function FirstStory({ article }: { article: ComponentArticle }) {
  return (
    <TransitionLink href={getArticleUrl(article)} className="group block">
      <article>
        {article.image && (
          <div
            data-balance-flex={STORY_PHOTO_FLEX}
            suppressHydrationWarning
            // Full width always: with a height set by BalanceColumns, the
            // aspect ratio would otherwise narrow the box to match
            className="relative mb-3 hidden aspect-[3/2] w-full overflow-hidden lg:block"
            style={{ height: "var(--balance-h, auto)" }}
          >
            <Image
              src={article.image}
              alt={article.imageTitle || ""}
              fill
              className="object-cover"
              style={article.imageFocus ? { objectPosition: article.imageFocus } : undefined}
              sizes="320px"
            />
          </div>
        )}
        <StoryText article={article} />
      </article>
    </TransitionLink>
  );
}

/** The second story: computers only, text only, under the first in the middle column */
function SecondStory({ article }: { article: ComponentArticle }) {
  return (
    <TransitionLink href={getArticleUrl(article)} className="group block">
      <article>
        <StoryText article={article} />
      </article>
    </TransitionLink>
  );
}

/** Kicker, headline, byline and summary; kicker and summary from tablets up, and the summary goes first if a column runs long */
function StoryText({ article }: { article: ComponentArticle }) {
  return (
    <>
      {article.kicker && (
        <span className="mb-1.5 hidden font-meta text-[12px] font-medium uppercase tracking-[0.08em] text-accent dark:text-[#d96b76] md:block">
          {article.kicker}
        </span>
      )}
      <h3 className="font-copy text-[20px] font-medium leading-[1.15] text-text-main transition-colors group-hover:text-accent md:text-[22px] md:leading-[1.12]">
        {article.richTitle || article.title}
      </h3>
      <Byline authors={article.authorLinks} date={newsBylineDate(article)} size="md" margin="mt-2" />
      {article.excerpt && (
        <p data-balance-trim className={`mt-2 hidden ${SUMMARY_CLASS} text-[15px] leading-[1.45] line-clamp-3 md:block`}>
          {article.excerpt}
        </p>
      )}
    </>
  );
}

/**
 * The homepage's News block: the lead with its photo, one or two more
 * stories, and the Senate and Executive Board boxes (two entries each, or a
 * box's one pinned article). Stories come from lib/homeNews.ts (newest
 * first, editor pins for 14 days).
 *
 * - Computers: one band of three columns (lead | two stories | Student
 *   Government) levelled to end on one line by BalanceColumns. The photos
 *   change height; the middle column's summaries go if it still runs long.
 *   The Student Government summaries always stay.
 * - Tablets: the lead large on the left with the first story under it
 *   (photo on the right), and the two Student Government boxes stacked on
 *   the right.
 * - Phones: the lead, the first story as a row, then the boxes.
 */
export default function HomeNews({ content }: { content: HomeNewsContent }) {
  const { lead, cards: stories, boxes } = content;
  if (!lead && stories.length === 0) return null;
  const hasBoxes = boxes.length > 0;
  const [first, second] = stories;

  return (
    <section data-section="news" aria-labelledby="home-news-heading">
      <HomeSectionHeading id="home-news-heading" title="News" href="/news" />
      <BalanceColumns
        when="(min-width: 1024px)"
        className={`grid grid-cols-1 gap-y-8 ${
          hasBoxes ? "md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] md:gap-x-6 md:gap-y-0" : ""
        } lg:grid-cols-[minmax(0,5fr)_minmax(0,3fr)_minmax(0,4fr)] lg:gap-x-[clamp(16px,2vw,24px)]`}
      >
        {lead && (
          <div
            data-balance-col
            suppressHydrationWarning
            className="flex flex-col md:col-start-1 md:row-start-1 lg:col-start-1 lg:row-start-1"
          >
            <NewsLead
              article={lead}
              position="south"
              frames={leadFrameStyles(null, lead.id, lead.imageFocus)}
              belowFold
              stackedRange={LEAD_PHOTO_FLEX}
            />
          </div>
        )}
        {first && (
          <div
            data-balance-col
            data-home-news-stories
            suppressHydrationWarning
            className={`flex flex-col border-t border-[var(--rule-color)] pt-5 md:col-start-1 md:row-start-2 md:mt-6 md:pt-6 lg:col-start-2 lg:row-start-1 lg:mt-0 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-[clamp(16px,2vw,24px)]`}
          >
            <FirstStory article={first} />
            {second && (
              <div className="mt-4 hidden border-t border-[var(--rule-color)] pt-4 lg:block">
                <SecondStory article={second} />
              </div>
            )}
          </div>
        )}
        {hasBoxes && (
          <StudentGovColumn
            boxes={boxes}
            keepSummaries
            className={`md:col-start-2 md:row-span-2 md:row-start-1 md:border-l md:border-[var(--rule-color)] md:pl-6 lg:col-start-3 lg:row-span-1 lg:row-start-1 lg:pl-[clamp(16px,2vw,24px)]`}
          />
        )}
      </BalanceColumns>
    </section>
  );
}
