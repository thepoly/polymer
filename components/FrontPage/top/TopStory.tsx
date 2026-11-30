import React from "react";
import Image from "next/image";
import TransitionLink from "@/components/TransitionLink";
import { SUMMARY_CLASS } from "@/components/summaryClass";
import { photoCredit } from "@/components/News/NewsLead";
import { getArticleUrl } from "@/utils/getArticleUrl";
import { leadDate, recentAge } from "@/utils/articleDates";
import { Byline } from "../Byline";
import type { Article } from "../types";

/**
 * The story cards the homepage's top is built from (components/FrontPage/top).
 * One look across layouts I to IV: kicker in red caps, serif headline,
 * Raleway byline and summary, as in the section blocks below.
 *
 * Dates follow docs/bylines.md: cards say "3 hours ago" for a story's first
 * week, then nothing; leads show the publish date after that week.
 */

const focus = "focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2";
const cardDate = (a: Article) => recentAge(a.publishedDate || a.isoDate);
const leadDateOf = (a: Article) => recentAge(a.publishedDate || a.isoDate) ?? leadDate(a);

const SECTION_NAMES: Record<string, string> = { news: "News", features: "Features", opinion: "Opinion", sports: "Sports" };

/** The story's kicker, or its section when it has none */
export function Kicker({ article, className = "" }: { article: Article; className?: string }) {
  const label = article.kicker || SECTION_NAMES[article.section] || null;
  if (!label) return null;
  return (
    <span className={`block font-meta text-[12px] font-medium uppercase tracking-[0.08em] text-accent dark:text-[#d96b76] ${className}`}>
      {label}
    </span>
  );
}

function Photo({
  article,
  sizes,
  flex,
  fold,
  priority = false,
  aspect = "aspect-[3/2]",
  className = "",
}: {
  article: Article;
  sizes: string;
  /** BalanceColumns' data-balance-flex: "wide,tall" width ÷ height range */
  flex?: string;
  /** BalanceColumns' data-balance-fold: keep the story's end on the first screen */
  fold?: string;
  priority?: boolean;
  aspect?: string;
  className?: string;
}) {
  const src = priority ? article.imageFull || article.image : article.image || article.imageFull;
  if (!src) return null;
  return (
    <div
      data-balance-flex={flex}
      data-balance-fold={fold}
      suppressHydrationWarning
      // Full width always: with a height set by BalanceColumns the aspect
      // ratio would otherwise narrow the box to match
      className={`relative w-full overflow-hidden bg-rule ${aspect} ${className}`}
      style={flex ? { height: "var(--balance-h, auto)" } : undefined}
    >
      <Image
        src={src}
        alt={article.imageTitle || ""}
        fill
        priority={priority}
        sizes={sizes}
        className="object-cover"
        style={article.imageFocus ? { objectPosition: article.imageFocus } : undefined}
      />
    </div>
  );
}

/**
 * A lead: photo above (with its credit), kicker, headline, summary and
 * byline. `size` sets the headline: "lead" (layouts I and II), "half" (each
 * of III's two leads) or "banner" (IV, across the page).
 */
export function LeadStory({
  article,
  size = "lead",
  sizes,
  flex,
  fold,
  centered = false,
  headlineFirst = false,
}: {
  article: Article;
  size?: "lead" | "half" | "banner";
  sizes: string;
  flex?: string;
  fold?: string;
  centered?: boolean;
  /** Kicker and headline over the photo (Layout I), rather than under it */
  headlineFirst?: boolean;
}) {
  const credit = photoCredit(article);
  const headline = {
    lead: "text-[28px] leading-[1.08] md:text-[34px] lg:text-[38px]",
    half: "text-[26px] leading-[1.1] md:text-[28px] lg:text-[32px]",
    banner: "text-[30px] leading-[1.05] md:text-[42px] lg:text-[50px]",
  }[size];
  const title = (
    <h2
      className={`mt-1.5 font-copy font-medium text-text-main transition-colors group-hover:text-accent ${headline} ${
        centered ? "mx-auto max-w-[26ch]" : ""
      }`}
    >
      {article.richTitle || article.title}
    </h2>
  );
  const photo = (
    <>
      <Photo
        article={article}
        sizes={sizes}
        flex={flex}
        fold={fold}
        priority
        aspect={size === "banner" ? "aspect-[3/2] md:aspect-[21/9]" : "aspect-[3/2]"}
        // Phones: edge to edge, like the section blocks' leads
        className={`-mx-4 !w-[calc(100%+2rem)] sm:mx-0 sm:!w-full ${headlineFirst ? "mt-3" : ""}`}
      />
      {credit && <p className="mt-1.5 text-right font-meta text-[11px] tracking-[0.02em] text-text-muted">{credit}</p>}
    </>
  );
  return (
    <TransitionLink href={getArticleUrl(article)} className={`group block ${focus}`}>
      <article data-balance-fold-end className={centered ? "text-center" : undefined}>
        {headlineFirst ? (
          <>
            <Kicker article={article} />
            {title}
            {photo}
          </>
        ) : (
          <>
            {photo}
            <Kicker article={article} className={credit ? "mt-2" : "mt-4"} />
            {title}
          </>
        )}
        {article.excerpt && (
          <p className={`mt-2.5 ${SUMMARY_CLASS} text-[16px] leading-[1.45] md:text-[17px] ${centered ? "mx-auto max-w-[60ch]" : ""}`}>
            {article.excerpt}
          </p>
        )}
        <Byline authors={article.authorLinks} date={leadDateOf(article)} size="lg" margin="mt-3" />
      </article>
    </TransitionLink>
  );
}

/** Photo above, kicker, headline, byline; the summary may go if its column runs long */
export function PhotoStory({ article, sizes, flex }: { article: Article; sizes: string; flex?: string }) {
  return (
    <TransitionLink href={getArticleUrl(article)} className={`group block ${focus}`}>
      <article>
        <Photo article={article} sizes={sizes} flex={flex} className="mb-3" />
        <Kicker article={article} />
        <h3 className="mt-1 font-copy text-[20px] font-medium leading-[1.15] text-text-main transition-colors group-hover:text-accent md:text-[21px]">
          {article.richTitle || article.title}
        </h3>
        <Byline authors={article.authorLinks} date={cardDate(article)} size="sm" margin="mt-1.5" />
        {article.excerpt && (
          <p data-balance-trim className={`mt-1.5 ${SUMMARY_CLASS} text-[14px] leading-[1.45] line-clamp-3`}>
            {article.excerpt}
          </p>
        )}
      </article>
    </TransitionLink>
  );
}

/** Kicker, headline, byline and a summary that may go; no photo */
export function TextStory({ article, large = false }: { article: Article; large?: boolean }) {
  return (
    <TransitionLink href={getArticleUrl(article)} className={`group block ${focus}`}>
      <article>
        <Kicker article={article} />
        <h3
          className={`mt-1 font-copy font-medium text-text-main transition-colors group-hover:text-accent ${
            large ? "text-[21px] leading-[1.15] md:text-[22px]" : "text-[19px] leading-[1.18]"
          }`}
        >
          {article.richTitle || article.title}
        </h3>
        <Byline authors={article.authorLinks} date={cardDate(article)} size="sm" margin="mt-1.5" />
        {article.excerpt && (
          <p data-balance-trim className={`mt-1.5 ${SUMMARY_CLASS} text-[14px] leading-[1.45] line-clamp-3`}>
            {article.excerpt}
          </p>
        )}
      </article>
    </TransitionLink>
  );
}

/**
 * A rail headline with a small square photo on the right (phones: every
 * secondary story). On computers its summary is an option BalanceColumns
 * shows when the rail has room.
 */
export function RailStory({ article }: { article: Article }) {
  return (
    <TransitionLink href={getArticleUrl(article)} className={`group flex items-start gap-3 ${focus}`}>
      <div className="min-w-0 flex-1">
        <Kicker article={article} className="text-[11px]" />
        <h3 className="mt-0.5 font-copy text-[18px] font-medium leading-[1.2] text-text-main transition-colors group-hover:text-accent">
          {article.richTitle || article.title}
        </h3>
        <Byline authors={article.authorLinks} date={cardDate(article)} size="sm" margin="mt-1" />
        {article.excerpt && (
          <p data-balance-opt suppressHydrationWarning className={`mt-1.5 ${SUMMARY_CLASS} text-[13px] leading-[1.45] line-clamp-3`}>
            {article.excerpt}
          </p>
        )}
      </div>
      {article.image && (
        <div className="relative aspect-square w-[72px] shrink-0 overflow-hidden bg-rule">
          <Image
            src={article.image}
            alt=""
            fill
            sizes="72px"
            className="object-cover"
            style={article.imageFocus ? { objectPosition: article.imageFocus } : undefined}
          />
        </div>
      )}
    </TransitionLink>
  );
}
