import React from "react";
import Image from "next/image";
import TransitionLink from "@/components/TransitionLink";
import { SUMMARY_CLASS } from "@/components/summaryClass";
import { photoCredit } from "@/components/News/NewsLead";
import { getArticleUrl } from "@/utils/getArticleUrl";
import { leadDate, recentAge } from "@/utils/articleDates";
import { isVoicePiece } from "@/lib/opinionVoice";
import { Byline } from "../Byline";
import type { Article } from "../types";

/**
 * The story cards the homepage's top is built from (components/FrontPage/top).
 * One look across the layouts: kicker in red caps, serif headline,
 * Raleway byline and summary, as in the section blocks below.
 *
 * Dates follow docs/bylines.md: cards say "3 hours ago" for a story's first
 * week, then nothing; leads show the publish date after that week.
 */

const focus = "focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2";

/**
 * Three equal columns with a rule centred in each 48px gap (a rule set as a
 * border with padding would narrow every column but the first). Layout II's
 * lead spans the first two, so its aside lines up with the row under it.
 */
export const THIRDS =
  "grid grid-cols-3 gap-x-12 [&>*+*]:relative [&>*+*]:before:absolute [&>*+*]:before:inset-y-0 " +
  "[&>*+*]:before:-left-6 [&>*+*]:before:w-px [&>*+*]:before:bg-rule [&>*+*]:before:content-['']";
/** Two of THIRDS' columns, ruled the same way, for inside a cell spanning two thirds */
export const HALVES = THIRDS.replace("grid-cols-3", "grid-cols-2");
const cardDate = (a: Article) => recentAge(a.publishedDate || a.isoDate);
const leadDateOf = (a: Article) => recentAge(a.publishedDate || a.isoDate) ?? leadDate(a);


/** The story's own kicker; none when it has none (never one made up from its section, 2026-12-02) */
export function Kicker({ article, className = "" }: { article: Article; className?: string }) {
  const label = article.kicker?.trim() || null;
  if (!label) return null;
  return (
    <span className={`block font-meta text-[12px] font-medium uppercase tracking-[0.08em] text-accent max-md:text-[14px] dark:text-[#d96b76] ${className}`}>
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
 * byline; `headlineFirst` puts the kicker and headline over the photo.
 * `fold` (BalanceColumns' data-balance-fold) can hold the lead's end on the
 * first screen; Layout I doesn't use it yet.
 */
export function LeadStory({
  article,
  sizes,
  flex,
  fold,
  headlineFirst = false,
}: {
  article: Article;
  sizes: string;
  flex?: string;
  fold?: string;
  /** Kicker and headline over the photo (Layout I), rather than under it */
  headlineFirst?: boolean;
}) {
  const credit = photoCredit(article);
  // From 768px up a lead is only ever in a computer layout (zoomed to fit on
  // tablets, TabletZoom), so it takes the computer size there
  const title = (
    <h2 className="mt-1.5 font-copy text-[30px] font-medium leading-[1.08] text-text-main transition-colors group-hover:text-accent md:text-[38px]">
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
        // Phones: edge to edge, like the section blocks' leads
        className={`-mx-4 !w-[calc(100%+2rem)] sm:mx-0 sm:!w-full ${headlineFirst ? "mt-3" : ""}`}
      />
      {credit && <p className="mt-1.5 text-right font-meta text-[11px] tracking-[0.02em] text-text-muted">{credit}</p>}
    </>
  );
  return (
    <TransitionLink href={getArticleUrl(article)} className={`group block ${focus}`}>
      <article data-balance-fold-end>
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
          <p className={`mt-2.5 ${SUMMARY_CLASS} text-[17px] leading-[1.45]`}>
            {article.excerpt}
          </p>
        )}
        <Byline authors={article.authorLinks} date={leadDateOf(article)} size="lg" margin="mt-3" />
      </article>
    </TransitionLink>
  );
}

/**
 * Safeguard for Layout II's lead (2026-12-02): its headline is on the
 * photo's foot, so the photo must end on the first screen. BalanceColumns'
 * fold does that by script; this CSS holds it too, should the script not
 * run (it once didn't after a layout switch). On computers the photo is no
 * taller than the window less the 170px above it (header and gap) and
 * BalanceColumns' 16px margin, and never wider than 2.4:1, the fold's own
 * limit (`cqw`: the photo's link is a size container). Tablets are left to
 * the script: their zoom (TabletZoom) scales viewport units.
 */
const FOLD_BACKSTOP = "lg:max-h-[calc(100svh-186px)] lg:min-h-[calc(100cqw/2.4)]";

/**
 * Layout II's lead (computers and tablets only): a wide photo across the
 * column with the headline set on it, in white over a dark fade at the
 * photo's foot (2026-12-02); then the lead's deck, tied to the photo: the
 * kicker and summary across the first two thirds, the byline in the last
 * (lined up with the rows of thirds under it, THIRDS). Without a summary
 * the deck is one line. The fold holds only the photo, whose foot carries
 * the headline. The photo and the deck are two links to the story (the
 * second skipped by the keyboard).
 */
export function WideLeadStory({
  article,
  sizes,
  flex,
  fold,
}: {
  article: Article;
  sizes: string;
  flex?: string;
  fold?: string;
}) {
  const credit = photoCredit(article);
  const href = getArticleUrl(article);
  return (
    <div>
      <TransitionLink data-balance-fold-end href={href} className={`@container relative block ${focus}`}>
        <Photo article={article} sizes={sizes} flex={flex} fold={fold} priority className={FOLD_BACKSTOP} />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/45 to-transparent px-7 pb-6 pt-28">
          <h2 className="max-w-[46rem] text-balance font-copy text-[42px] font-medium leading-[1.06] text-white [text-shadow:0_1px_3px_rgb(0_0_0/0.5)]">
            {article.richTitle || article.title}
          </h2>
        </div>
      </TransitionLink>
      {credit && <p className="mt-1.5 text-right font-meta text-[11px] tracking-[0.02em] text-text-muted">{credit}</p>}
      <TransitionLink
        href={href}
        tabIndex={-1}
        aria-label={article.title}
        className={`grid grid-cols-3 items-start gap-x-12 ${credit ? "mt-0.5" : "mt-3"}`}
      >
        <div className="col-span-2">
          <Kicker article={article} />
          {article.excerpt && (
            <p className={`mt-1.5 ${SUMMARY_CLASS} text-[18px] leading-[1.45]`}>{article.excerpt}</p>
          )}
        </div>
        <Byline authors={article.authorLinks} date={leadDateOf(article)} size="lg" margin="mt-0" />
      </TransitionLink>
    </div>
  );
}

/**
 * Photo above, kicker, headline, byline; the summary may go if its column
 * runs long. `small` (phones' pair, two side by side): a smaller headline
 * and no summary.
 */
export function PhotoStory({
  article,
  sizes,
  flex,
  small = false,
  bylineSize = "sm",
}: {
  article: Article;
  sizes: string;
  flex?: string;
  small?: boolean;
  /** The phone top passes "md" */
  bylineSize?: "sm" | "md";
}) {
  return (
    <TransitionLink href={getArticleUrl(article)} className={`group block ${focus}`}>
      <article>
        <Photo article={article} sizes={sizes} flex={flex} className={small ? "mb-2.5" : "mb-3"} />
        <Kicker article={article} />
        <h3
          className={`mt-1 font-copy font-medium text-text-main transition-colors group-hover:text-accent ${
            small ? "text-[19px] leading-[1.2]" : "text-[22px] leading-[1.15] md:text-[21px]"
          }`}
        >
          {article.richTitle || article.title}
        </h3>
        <Byline authors={article.authorLinks} date={cardDate(article)} size={bylineSize} margin="mt-1.5" />
        {!small && article.excerpt && (
          <p data-balance-trim className={`mt-1.5 ${SUMMARY_CLASS} text-[14px] leading-[1.45] line-clamp-3 max-md:text-[15px]`}>
            {article.excerpt}
          </p>
        )}
      </article>
    </TransitionLink>
  );
}

/**
 * A voice piece's opening quote mark (“), drawn rather than typed: on iOS
 * the serif's glyph came out as small plain quotes (2026-12-02). 48px of
 * type's worth on computers, 56px on phones, in the accent red.
 */
function QuoteMark() {
  return (
    <span aria-hidden="true" className="block pt-1 text-[48px] leading-none text-accent max-md:text-[56px] dark:text-[#d96b76]">
      <svg viewBox="0 0 22 18" className="block h-[0.36em] w-[0.44em]" fill="currentColor">
        <path d="M9.4 1.2C5 2.8 1 6.8 1 12.4c0 3 2 5 4.4 5 2.3 0 4-1.7 4-3.9 0-2.2-1.6-3.8-3.7-3.8-.8 0-1.4.2-1.9.5.6-3.3 2.9-6.2 6-7.8Z" />
        <path d="M21.4 1.2c-4.4 1.6-8.4 5.6-8.4 11.2 0 3 2 5 4.4 5 2.3 0 4-1.7 4-3.9 0-2.2-1.6-3.8-3.7-3.8-.8 0-1.4.2-1.9.5.6-3.3 2.9-6.2 6-7.8Z" />
      </svg>
    </span>
  );
}

/**
 * Kicker, headline, byline and a summary that may go (`summary={false}`:
 * none); no photo.
 *
 * A voice piece (lib/opinionVoice.ts: a column, op-ed, editorial, letter…)
 * is set as a voice, at every width: a large red opening quote mark beside
 * the text, and an italic headline (2026-12-02, the homepage convention).
 */
export function TextStory({
  article,
  summary = true,
  bylineSize = "sm",
  large = false,
}: {
  article: Article;
  summary?: boolean;
  /** The phone top passes "md" */
  bylineSize?: "sm" | "md";
  /** A size up (22px): Layout II's row of headlines under its lead, which has no photos to carry it */
  large?: boolean;
}) {
  const voice = isVoicePiece(article);
  const text = (
    <>
      <Kicker article={article} />
      <h3
        className={`mt-1 font-copy font-medium text-text-main transition-colors group-hover:text-accent ${
          voice ? "italic " : ""
        }${large ? "text-[22px] leading-[1.15]" : "text-[19px] leading-[1.18]"} ${
          // Phones: voices a size up, as their quote mark is
          voice ? "max-md:text-[21px]" : "max-md:text-[20px]"
        }`}
      >
        {article.richTitle || article.title}
      </h3>
      <Byline authors={article.authorLinks} date={cardDate(article)} size={bylineSize} margin="mt-1.5" />
      {summary && article.excerpt && (
        <p data-balance-trim className={`mt-1.5 ${SUMMARY_CLASS} text-[14px] leading-[1.45] line-clamp-3`}>
          {article.excerpt}
        </p>
      )}
    </>
  );
  return (
    <TransitionLink href={getArticleUrl(article)} className={`group block ${focus}`}>
      {voice ? (
        <article className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-2.5">
          <QuoteMark />
          <div className="min-w-0">{text}</div>
        </article>
      ) : (
        <article>{text}</article>
      )}
    </TransitionLink>
  );
}
