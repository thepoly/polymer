import React from "react";
import Image from "next/image";
import TransitionLink from "@/components/TransitionLink";
import { SUMMARY_CLASS } from "@/components/summaryClass";
import { getArticleUrl } from "@/utils/getArticleUrl";
import { recentAge } from "@/utils/articleDates";
import type { Article } from "../types";
import { Byline } from "../Byline";
import { Kicker } from "./TopStory";

const focus = "focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2";

/** Joining the staff: a small red label, a serif line and a red button, centred */
function GetInvolved({ className = "" }: { className?: string }) {
  return (
    <section aria-labelledby="home-get-involved" className={`flex flex-col items-center justify-center text-center ${className}`}>
      <p className="font-meta text-[14px] font-semibold uppercase tracking-[0.12em] text-accent dark:text-[#d96b76]">Join The Poly</p>
      <h2 id="home-get-involved" className="mt-1.5 text-balance font-copy text-[24px] leading-[1.2] text-text-main">
        Write, shoot or design for the paper
      </h2>
      <TransitionLink
        href="/get-involved"
        className={`group mt-3 inline-flex items-center gap-2 bg-accent px-5 py-2.5 font-meta text-[14px] font-semibold text-white transition-opacity hover:opacity-90 ${focus}`}
      >
        Get involved
        <span
          aria-hidden="true"
          className="inline-block transition-transform duration-200 group-hover:translate-x-1 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
        >
          →
        </span>
      </TransitionLink>
    </section>
  );
}

/** The newest photo story: its photo beside its kicker, headline, byline and summary (stacked on phones) */
function PhotoStoryHighlight({ article, className = "" }: { article: Article; className?: string }) {
  const src = article.image || article.imageFull;
  return (
    <section aria-labelledby="home-photo-story" className={className}>
      <TransitionLink href={getArticleUrl(article)} className={`group block ${focus}`}>
        <article className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] sm:items-center sm:gap-5">
          {src && (
            <div className="relative aspect-[3/2] w-full overflow-hidden bg-rule">
              <Image
                src={src}
                alt={article.imageTitle || ""}
                fill
                sizes="(max-width: 639px) 100vw, (max-width: 1023px) 55vw, 340px"
                className="object-cover"
                style={article.imageFocus ? { objectPosition: article.imageFocus } : undefined}
              />
            </div>
          )}
          <div className="min-w-0">
            <Kicker article={article} />
            <h2
              id="home-photo-story"
              className="mt-1 text-balance font-copy text-[22px] font-medium leading-[1.12] text-text-main transition-colors group-hover:text-accent md:text-[24px]"
            >
              {article.richTitle || article.title}
            </h2>
            <Byline authors={article.authorLinks} date={recentAge(article.publishedDate || article.isoDate)} size="sm" margin="mt-1.5" />
            {article.excerpt && (
              <p className={`mt-1.5 ${SUMMARY_CLASS} text-[14px] leading-[1.45] line-clamp-3`}>{article.excerpt}</p>
            )}
          </div>
        </article>
      </TransitionLink>
    </section>
  );
}

/**
 * The band under the homepage's top. Computers: Get Involved and the newest
 * photo story, in the top's own 3-6-3 columns, so the photo story sits under
 * the lead's column. Tablets: the photo story across, Get Involved under it.
 * Phones: one after another. The newsletter moved into the top's left column
 * (2026-12-01); its old spot (the third column) is left empty for now, to be
 * filled later.
 */
export default function ReaderBand({ photoStory }: { photoStory: Article | null }) {
  const sides = "mt-6 border-t border-rule pt-6 lg:mt-0 lg:border-t-0 lg:pt-0";
  return (
    <div
      className={`mt-10 grid grid-cols-1 border-t border-rule pt-6 md:mt-8 md:grid-cols-2 md:gap-x-8 lg:mt-9 lg:gap-x-6 ${
        photoStory ? "lg:grid-cols-[minmax(0,3fr)_minmax(0,6fr)_minmax(0,3fr)]" : ""
      }`}
    >
      {photoStory && (
        <PhotoStoryHighlight
          article={photoStory}
          className="md:col-span-2 lg:col-span-1 lg:col-start-2 lg:row-start-1 lg:border-l lg:border-rule lg:pl-6"
        />
      )}
      <GetInvolved className={`${photoStory ? sides : "md:py-2"} lg:col-start-1 lg:row-start-1`} />
    </div>
  );
}
