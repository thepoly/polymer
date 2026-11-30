import React from "react";
import Image from "next/image";
import BalanceColumns from "@/components/BalanceColumns";
import TransitionLink from "@/components/TransitionLink";
import { SUMMARY_CLASS } from "@/components/summaryClass";
import { photoCredit } from "@/components/News/NewsLead";
import { getArticleUrl } from "@/utils/getArticleUrl";
import { leadDate, recentAge } from "@/utils/articleDates";
import type { HomeTopContent } from "@/lib/homeTopData";
import type { Article } from "../types";
import { Byline } from "../Byline";
import HomeSectionHeading from "../HomeSectionHeading";
import MostRead from "./MostRead";
import NewsletterSignup from "./NewsletterSignup";
import PrintEdition from "./PrintEdition";
import ReaderLinks from "./ReaderLinks";
import { Kicker, LeadStory, PhotoStory, RailStory, TextStory } from "./TopStory";

/**
 * The homepage's top: the editors' chosen layout (I to IV, lib/homeTop.ts),
 * then the print edition band. docs/homepage.md has the full description.
 *
 * Computers get the layout's own arrangement; phones and tablets get one
 * shared arrangement for every layout (the lead, then the rest as a list),
 * each copy hidden at the other's widths. Both copies give the lead photo
 * the same `sizes`, so the browser fetches it once.
 */

const LEAD_SIZES = "(max-width: 1023px) 100vw, 800px";
/** Lead photo: 16:9 to 5:4 while the columns level; the fold keeps the lead's text on the first screen */
const LEAD_FLEX = "1.7778,1.25";
/** II's lead sits in a narrower middle column, so it may go as tall as square to meet the outer columns */
const CENTRE_LEAD_FLEX = "1.7778,1";
const FOLD_WIDEST = "2.2";
const STORY_FLEX = "2,1.3333";
/** I's outer columns are narrow, so their photos may go as tall as square to meet the middle */
const SIDE_FLEX = "1.7778,1";
const colRule = "lg:border-l lg:border-rule lg:pl-6";
const stack = "flex flex-col [&>*+*]:mt-5 [&>*+*]:border-t [&>*+*]:border-rule [&>*+*]:pt-5";

const present = (list: (Article | undefined)[]) => list.filter((a): a is Article => Boolean(a));

/** The print edition inside the top (Layout I), with no visible heading (screen readers still get one) */
function InPrint({ id, issue }: { id: string; issue: NonNullable<HomeTopContent["printIssue"]> }) {
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="sr-only">
        In Print
      </h2>
      <PrintEdition issue={issue} compact />
    </section>
  );
}

/** Layouts whose top holds the print edition, so the band under it doesn't */
const PRINT_IN_TOP: ReadonlySet<HomeTopContent["layout"]> = new Set(["i"]);

/** A photo story in I's narrow outer columns; a headline if no photo story was left to fill it */
function SideColumnStory({ article }: { article: Article }) {
  return article.image ? (
    <PhotoStory article={article} sizes="300px" flex={SIDE_FLEX} />
  ) : (
    <TextStory article={article} />
  );
}

/**
 * I: three columns, the lead in the middle (Daily Bruin style). Middle: the
 * lead's kicker and headline over its photo, two photo stories side by side,
 * then the print edition (compact). Left: two photo stories, then a headline without its photo. Right:
 * a compact Most Read between two photo stories.
 */
function LayoutI({ content }: { content: HomeTopContent }) {
  const { plan, mostRead, printIssue } = content;
  const left = present([plan["left-0"], plan["left-1"], plan["left-2"]]);
  const under = present([plan["under-0"], plan["under-1"]]);
  return (
    <BalanceColumns
      when="(min-width: 1024px)"
      className="grid grid-cols-[minmax(0,3fr)_minmax(0,6fr)_minmax(0,3fr)] gap-x-6"
    >
      <div data-balance-col suppressHydrationWarning className={stack}>
        {left.map((a, i) => (i < 2 ? <SideColumnStory key={a.id} article={a} /> : <TextStory key={a.id} article={a} />))}
      </div>
      <div data-balance-col suppressHydrationWarning className={`flex flex-col ${colRule}`}>
        <div className={stack}>
          {plan.lead && (
            <LeadStory article={plan.lead} sizes={LEAD_SIZES} flex={CENTRE_LEAD_FLEX} headlineFirst />
          )}
          {under.length > 0 && (
            <div className="grid grid-cols-2 gap-x-6 [&>*+*]:border-l [&>*+*]:border-rule [&>*+*]:pl-6">
              {under.map((a) => (
                <PhotoStory key={a.id} article={a} sizes="380px" flex={STORY_FLEX} />
              ))}
            </div>
          )}
          {printIssue && <InPrint id="home-print" issue={printIssue} />}
        </div>
      </div>
      <div data-balance-col suppressHydrationWarning className={`flex flex-col ${colRule}`}>
        <div className={stack}>
          {plan["right-0"] && <SideColumnStory article={plan["right-0"]} />}
          <MostRead id="home-most-read" articles={mostRead} compact />
          {plan["right-1"] && <SideColumnStory article={plan["right-1"]} />}
        </div>
      </div>
    </BalanceColumns>
  );
}

/** II: the lead with two photo stories under it; three headlines and Most Read in the rail */
function LayoutII({ content }: { content: HomeTopContent }) {
  const { plan, mostRead } = content;
  const pair = present([plan["pair-0"], plan["pair-1"]]);
  const rail = present([plan["rail-0"], plan["rail-1"], plan["rail-2"]]);
  return (
    <BalanceColumns when="(min-width: 1024px)" className="grid grid-cols-[minmax(0,8fr)_minmax(0,4fr)] gap-x-6">
      <div data-balance-col data-balance-art-first suppressHydrationWarning className="flex flex-col">
        {plan.lead && <LeadStory article={plan.lead} sizes={LEAD_SIZES} flex={LEAD_FLEX} fold={FOLD_WIDEST} />}
        {pair.length > 0 && (
          <div className="mt-6 grid grid-cols-2 gap-x-6 border-t border-rule pt-5">
            {pair.map((a) => (
              <PhotoStory key={a.id} article={a} sizes="380px" flex={STORY_FLEX} />
            ))}
          </div>
        )}
      </div>
      <div data-balance-col suppressHydrationWarning className={`flex flex-col ${colRule}`}>
        <div className={stack}>
          {rail.map((a) => (
            <RailStory key={a.id} article={a} />
          ))}
        </div>
        <MostRead id="home-most-read" articles={mostRead} className="mt-7" />
      </div>
    </BalanceColumns>
  );
}

/** III: two leads side by side, three headlines under them; two headlines and Most Read in the rail */
function LayoutIII({ content }: { content: HomeTopContent }) {
  const { plan, mostRead } = content;
  const leads = present([plan.lead, plan["lead-2"]]);
  const row = present([plan["row-0"], plan["row-1"], plan["row-2"]]);
  const rail = present([plan["rail-0"], plan["rail-1"]]);
  return (
    <BalanceColumns when="(min-width: 1024px)" className="grid grid-cols-[minmax(0,9fr)_minmax(0,3fr)] gap-x-6">
      <div data-balance-col data-balance-art-first suppressHydrationWarning className="flex flex-col">
        <div className="grid grid-cols-2">
          {leads.map((a, i) => (
            <div key={a.id} className={i === 1 ? "border-l border-rule pl-6" : "pr-6"}>
              <LeadStory article={a} size="half" sizes="(max-width: 1023px) 100vw, 440px" flex={LEAD_FLEX} fold={FOLD_WIDEST} />
            </div>
          ))}
        </div>
        {row.length > 0 && (
          <div className="mt-6 grid grid-cols-3 gap-x-6 border-t border-rule pt-5 [&>*+*]:border-l [&>*+*]:border-rule [&>*+*]:pl-6">
            {row.map((a) => (
              <TextStory key={a.id} article={a} />
            ))}
          </div>
        )}
      </div>
      <div data-balance-col suppressHydrationWarning className={`flex flex-col ${colRule}`}>
        <div className={stack}>
          {rail.map((a) => (
            <RailStory key={a.id} article={a} />
          ))}
        </div>
        <MostRead id="home-most-read" articles={mostRead} className={rail.length > 0 ? "mt-7" : ""} />
      </div>
    </BalanceColumns>
  );
}

/**
 * IV's lead: the photo across the page, as tall as the window allows while
 * the headline stays on the first screen; the headline on the left under
 * it, the summary and byline on the right.
 */
function BannerLead({ article }: { article: Article }) {
  const credit = photoCredit(article);
  const src = article.imageFull || article.image;
  return (
    <TransitionLink href={getArticleUrl(article)} className="group block focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2">
      <article>
        {src && (
          <div className="relative h-[clamp(280px,calc(100svh_-_400px),520px)] w-full overflow-hidden bg-rule">
            <Image
              src={src}
              alt={article.imageTitle || ""}
              fill
              priority
              sizes={LEAD_SIZES.replace("800px", "1220px")}
              className="object-cover"
              style={article.imageFocus ? { objectPosition: article.imageFocus } : undefined}
            />
          </div>
        )}
        {credit && <p className="mt-1.5 text-right font-meta text-[11px] tracking-[0.02em] text-text-muted">{credit}</p>}
        <div className="mt-2 grid grid-cols-[minmax(0,7fr)_minmax(0,5fr)] items-end gap-x-8">
          <div>
            <Kicker article={article} />
            <h2 className="mt-1.5 font-copy text-[44px] font-medium leading-[1.04] text-text-main transition-colors group-hover:text-accent xl:text-[50px]">
              {article.richTitle || article.title}
            </h2>
          </div>
          <div className="border-l border-rule pl-6">
            {article.excerpt && <p className={`${SUMMARY_CLASS} text-[17px] leading-[1.45]`}>{article.excerpt}</p>}
            <Byline
              authors={article.authorLinks}
              date={recentAge(article.publishedDate || article.isoDate) ?? leadDate(article)}
              size="lg"
              margin="mt-3"
            />
          </div>
        </div>
      </article>
    </TransitionLink>
  );
}

/** IV: the banner lead, then three columns of a photo story over a headline, and Most Read */
function LayoutIV({ content }: { content: HomeTopContent }) {
  const { plan, mostRead } = content;
  const columns = [0, 1, 2].flatMap((i) => {
    const stories = present([plan[`row-${i}`], plan[`under-${i}`]]);
    return stories.length > 0 ? [stories] : [];
  });
  return (
    <div>
      {plan.lead && <BannerLead article={plan.lead} />}
      <BalanceColumns when="(min-width: 1024px)" className="mt-6 grid grid-cols-4 border-t border-rule pt-5">
        {columns.map(([photo, under], i) => (
          <div
            key={photo.id}
            data-balance-col
            suppressHydrationWarning
            className={`flex flex-col pr-6 ${i > 0 ? "border-l border-rule pl-6" : ""}`}
          >
            <PhotoStory article={photo} sizes="270px" flex={STORY_FLEX} />
            {under && (
              <div className="mt-5 border-t border-rule pt-5">
                <TextStory article={under} />
              </div>
            )}
          </div>
        ))}
        <div data-balance-col suppressHydrationWarning className="flex flex-col border-l border-rule pl-6">
          <MostRead id="home-most-read" articles={mostRead} />
        </div>
      </BalanceColumns>
    </div>
  );
}

const DESKTOP = { i: LayoutI, ii: LayoutII, iii: LayoutIII, iv: LayoutIV } as const;

/**
 * Phones and tablets, every layout: the lead(s), the other stories as a list,
 * then Most Read. Without Most Read, tablets split the list over both columns.
 */
function CompactTop({ content }: { content: HomeTopContent }) {
  const { plan, mostRead, layout, printIssue } = content;
  const leads = present(layout === "iii" ? [plan.lead, plan["lead-2"]] : [plan.lead]);
  const leadIds = new Set(leads.map((a) => String(a.id)));
  const rest = present(Object.values(plan)).filter((a) => !leadIds.has(String(a.id)));
  const half = Math.ceil(rest.length / 2);
  return (
    <div className="flex flex-col gap-8">
      {leads.map((a, i) => (
        <div key={a.id} className={i > 0 ? "border-t border-rule pt-6" : undefined}>
          <LeadStory article={a} size={layout === "iv" ? "banner" : "lead"} sizes={LEAD_SIZES} />
        </div>
      ))}
      {mostRead.length > 0 ? (
        <div className="grid grid-cols-1 gap-x-8 md:grid-cols-2">
          <div className={stack}>
            {rest.map((a) => (
              <RailStory key={a.id} article={a} />
            ))}
          </div>
          <MostRead
            id="home-most-read-compact"
            articles={mostRead}
            className="mt-8 border-t border-rule pt-6 md:mt-0 md:border-l md:border-t-0 md:pl-8 md:pt-0"
          />
        </div>
      ) : (
        // Phones: one list. Tablets: the list's two halves side by side.
        <div className="grid grid-cols-1 gap-x-8 md:grid-cols-2">
          <div className={stack}>
            {rest.slice(0, half).map((a) => (
              <RailStory key={a.id} article={a} />
            ))}
          </div>
          {rest.length > half && (
            <div className={`${stack} mt-5 border-t border-rule pt-5 md:mt-0 md:border-l md:border-t-0 md:pl-8 md:pt-0`}>
              {rest.slice(half).map((a) => (
                <RailStory key={a.id} article={a} />
              ))}
            </div>
          )}
        </div>
      )}
      {PRINT_IN_TOP.has(layout) && printIssue && (
        <div className="border-t border-rule pt-6">
          <InPrint id="home-print-compact" issue={printIssue} />
        </div>
      )}
    </div>
  );
}

/**
 * Print edition beside the newsletter, tips and social links. In layouts
 * that hold the print edition in the top (I), just the newsletter and the
 * links, side by side.
 */
function PrintBand({ content }: { content: HomeTopContent }) {
  const printIssue = PRINT_IN_TOP.has(content.layout) ? null : content.printIssue;
  return (
    <section aria-labelledby="home-print-heading" className="mt-10 md:mt-8 lg:mt-9">
      <HomeSectionHeading id="home-print-heading" title={printIssue ? "In Print" : "Stay Connected"} />
      <div className={`grid grid-cols-1 gap-8 ${printIssue ? "lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-10" : ""}`}>
        {printIssue && <PrintEdition issue={printIssue} />}
        <div className={`grid grid-cols-1 gap-7 md:grid-cols-2 ${printIssue ? "lg:flex lg:flex-col lg:justify-center lg:gap-8" : "lg:gap-10"}`}>
          <NewsletterSignup />
          <div
            className={`flex flex-col gap-6 border-t border-rule pt-6 md:border-l md:border-t-0 md:pl-8 md:pt-0 ${
              printIssue ? "lg:border-l-0 lg:border-t lg:pl-0 lg:pt-7" : "lg:pl-10"
            }`}
          >
            <ReaderLinks />
          </div>
        </div>
      </div>
    </section>
  );
}

export default function HomeTop({ content }: { content: HomeTopContent }) {
  const Desktop = DESKTOP[content.layout];
  return (
    <div data-frontpage-top data-homepage-layout={content.layout}>
      <div className="pt-5 md:pt-7">
        <div className="hidden lg:block">
          <Desktop content={content} />
        </div>
        <div className="lg:hidden">
          <CompactTop content={content} />
        </div>
      </div>
      <PrintBand content={content} />
    </div>
  );
}
