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
import MostRead from "./MostRead";
import NewsletterSignup from "./NewsletterSignup";
import PrintEdition from "./PrintEdition";
import TabletZoom, { UNZOOM, UNZOOM_IMAGES } from "./TabletZoom";
import { Kicker, LeadStory, PhotoStory, RailStory, TextStory } from "./TopStory";
import { isVoicePiece } from "@/lib/opinionVoice";

/**
 * The homepage's top: the editors' chosen layout (I to IV, lib/homeTop.ts).
 * docs/homepage.md has the full description.
 *
 * Computers get the layout's own arrangement, and so do tablets, shrunk to
 * fit (TabletZoom); phones get one shared arrangement for every layout (the
 * lead, then the rest as a list), each copy hidden at the other's widths.
 * Both copies give the lead photo the same `sizes`, so the browser fetches
 * it once.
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
/** Where the computer layouts show (tablets get them zoomed, TabletZoom) */
const SIDE_BY_SIDE = "(min-width: 768px)";
const colRule = "border-l border-rule pl-6";
/**
 * A column of items with a rule between each. An item marked `data-bare`
 * (something with its own edge: the newsletter's photo box, Most Read under
 * its red-ruled heading, the print edition's paper) gets no rule above or
 * below it, just the gap: a rule beside an edge only doubles it (2026-12-01).
 */
const stack =
  "flex flex-col [&>*+*]:mt-5 [&>*+*]:border-t [&>*+*]:border-rule [&>*+*]:pt-5 " +
  "[&>[data-bare]]:border-t-0 [&>[data-bare]]:pt-0 [&>[data-bare]+*]:border-t-0 [&>[data-bare]+*]:pt-0";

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

/** Layouts whose top holds the print edition (the others show none) */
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
 * then the print edition (compact). Left: a photo story, the newsletter box
 * (NewsletterSignup), a photo story, then a headline without its photo. Right:
 * a compact Most Read, two photo stories, then a headline without its photo.
 */
function LayoutI({ content }: { content: HomeTopContent }) {
  const { plan, mostRead, printIssue, newsletterPhoto } = content;
  const left = present([plan["left-0"], plan["left-1"], plan["left-2"]]);
  const under = present([plan["under-0"], plan["under-1"]]);
  const leftStory = (a: Article, i: number) =>
    i < 2 ? <SideColumnStory key={a.id} article={a} /> : <TextStory key={a.id} article={a} />;
  return (
    <BalanceColumns
      when={SIDE_BY_SIDE}
      className="grid grid-cols-[minmax(0,3fr)_minmax(0,6fr)_minmax(0,3fr)] gap-x-6"
    >
      <div data-balance-col suppressHydrationWarning className={stack}>
        {left.slice(0, 1).map(leftStory)}
        {/* Wrapped so the stack's gap sits outside the photo box, not
            inside it. Its photo, pinned to the screen, keeps full size on
            tablets: it covers the window, not the zoomed top. */}
        <div data-bare className={UNZOOM_IMAGES}>
          <NewsletterSignup photo={newsletterPhoto} />
        </div>
        {left.slice(1).map((a, i) => leftStory(a, i + 1))}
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
          {printIssue && (
            // Full size on tablets: the page turn's canvas is placed by
            // measurement, which a zoom would throw off
            <div data-bare className={UNZOOM}>
              <InPrint id="home-print" issue={printIssue} />
            </div>
          )}
        </div>
      </div>
      <div data-balance-col suppressHydrationWarning className={`flex flex-col ${colRule}`}>
        <div className={stack}>
          <div data-bare>
            <MostRead id="home-most-read" articles={mostRead} compact />
          </div>
          {plan["right-0"] && <SideColumnStory article={plan["right-0"]} />}
          {plan["right-1"] && <SideColumnStory article={plan["right-1"]} />}
          {plan["right-2"] && <TextStory article={plan["right-2"]} />}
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
    <BalanceColumns when={SIDE_BY_SIDE} className="grid grid-cols-[minmax(0,8fr)_minmax(0,4fr)] gap-x-6">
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
    <BalanceColumns when={SIDE_BY_SIDE} className="grid grid-cols-[minmax(0,9fr)_minmax(0,3fr)] gap-x-6">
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
      <BalanceColumns when={SIDE_BY_SIDE} className="mt-6 grid grid-cols-4 border-t border-rule pt-5">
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

/** Phones' pair: the stories each layout sets beside each other under its lead */
const PAIR_KEYS: Record<HomeTopContent["layout"], string[]> = {
  i: ["under-0", "under-1"],
  ii: ["pair-0", "pair-1"],
  iii: [],
  iv: ["row-0", "row-1"],
};


/** Two stories in equal columns with the rule centred in the gap between them */
function PhoneTwoUp({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative grid grid-cols-2 gap-x-6">
      <span aria-hidden="true" className="absolute inset-y-0 left-1/2 w-px bg-rule" />
      {children}
    </div>
  );
}

/**
 * Phones, every layout, in the computer layouts' order of rank (2026-12-01):
 * the lead(s); two photo stories side by side (the pair under the lead on
 * a computer); one photo story across the page with its summary; a voice
 * piece (lib/opinionVoice.ts: a red quote mark, italic); the newsletter
 * box; Most Read (compact); another photo story across the page (only a
 * story with a photo fills it); a second voice piece, so Most Read isn't
 * next to the print edition; the print edition (2026-12-02). Phones skip
 * the stories left over. A pair needs two
 * stories with photos (the layout's pair, then any others); without them
 * the stories move down a rank.
 */
function CompactTop({ content }: { content: HomeTopContent }) {
  const { plan, mostRead, layout, printIssue, newsletterPhoto } = content;
  const leads = present(layout === "iii" ? [plan.lead, plan["lead-2"]] : [plan.lead]);
  const used = new Set(leads.map((a) => String(a.id)));
  const rest = present(Object.values(plan)).filter((a) => !used.has(String(a.id)));
  const take = (a: Article | undefined) => {
    if (a) used.add(String(a.id));
    return a;
  };
  const withPhoto = (a: Article | undefined): a is Article => Boolean(a?.image) && !used.has(String(a!.id));
  const pairPick = present(PAIR_KEYS[layout].map((k) => plan[k])).filter(withPhoto);
  for (const a of rest) if (pairPick.length < 2 && withPhoto(a) && !pairPick.includes(a)) pairPick.push(a);
  const pair = pairPick.length === 2 ? pairPick.map((a) => take(a)!) : [];
  const feature = take(rest.find(withPhoto));
  const secondFeature = take(rest.find(withPhoto));
  const [voiceAbove, voiceBelow] = rest.filter((a) => !used.has(String(a.id)) && isVoicePiece(a));
  return (
    <div className={stack}>
      {leads.map((a) => (
        <LeadStory key={a.id} article={a} size={layout === "iv" ? "banner" : "lead"} sizes={LEAD_SIZES} />
      ))}
      {pair.length === 2 && (
        <PhoneTwoUp>
          {pair.map((a) => (
            <PhotoStory key={a.id} article={a} sizes="50vw" small bylineSize="md" />
          ))}
        </PhoneTwoUp>
      )}
      {feature && <PhotoStory article={feature} sizes="100vw" bylineSize="md" />}
      {voiceAbove && <TextStory article={voiceAbove} summary={false} bylineSize="md" />}
      {/* Edge to edge, as the Get involved page's windows are */}
      <div data-bare>
        <NewsletterSignup id="home-newsletter-compact" photo={newsletterPhoto} slim className="mx-[calc(50%_-_50vw)]" />
      </div>
      {mostRead.length > 0 && (
        <div data-bare>
          <MostRead id="home-most-read-compact" articles={mostRead} compact />
        </div>
      )}
      {secondFeature && <PhotoStory article={secondFeature} sizes="100vw" bylineSize="md" />}
      {voiceBelow && <TextStory article={voiceBelow} summary={false} bylineSize="md" />}
      {PRINT_IN_TOP.has(layout) && printIssue && (
        <div data-bare>
          <InPrint id="home-print-compact" issue={printIssue} />
        </div>
      )}
    </div>
  );
}

export default function HomeTop({ content }: { content: HomeTopContent }) {
  const Desktop = DESKTOP[content.layout];
  return (
    <div data-frontpage-top data-homepage-layout={content.layout}>
      <div className="pt-3.5 md:pt-7">
        <div className="hidden md:block">
          <TabletZoom>
            <Desktop content={content} />
          </TabletZoom>
        </div>
        <div className="md:hidden">
          <CompactTop content={content} />
        </div>
      </div>
    </div>
  );
}
