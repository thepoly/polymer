import React from "react";
import BalanceColumns from "@/components/BalanceColumns";
import type { HomeTopContent } from "@/lib/homeTopData";
import type { Article } from "../types";
import GetInvolvedPromo from "./GetInvolvedPromo";
import MostRead from "./MostRead";
import NewsletterSignup from "./NewsletterSignup";
import PrintEdition from "./PrintEdition";
import TabletZoom, { UNZOOM, UNZOOM_IMAGES } from "./TabletZoom";
import { HALVES, LeadStory, PhotoStory, TextStory, THIRDS, WideLeadStory } from "./TopStory";
import { isVoicePiece } from "@/lib/opinionVoice";

/**
 * The homepage's top: Layouts I and II (lib/homeTop.ts). docs/homepage.md
 * has the full description.
 *
 * Computers get the layout's own arrangement, and so do tablets, shrunk to
 * fit (TabletZoom); phones get their own one-column arrangement
 * (CompactTop), the same whichever layout computers show, each copy hidden
 * at the other's widths.
 * Both copies give the lead photo the same `sizes`, so the browser fetches
 * it once.
 */

const LEAD_SIZES = "(max-width: 1023px) 100vw, 800px";
/** The lead sits in the narrower middle column, so it may go as tall as square to meet the outer columns */
const CENTRE_LEAD_FLEX = "1.7778,1";
/**
 * II's lead runs two thirds of the page wide: from 2.4:1 (held there by the
 * fold, so its headline shows on the first screen) to 3:2
 */
const WIDE_LEAD_FLEX = "2.4,1.5";
/** The fold holds the photo alone, since its foot carries the headline */
const WIDE_LEAD_FOLD = "2.4";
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
  const { plan, mostRead, printIssue, newsletterPhoto, getInvolvedPhoto } = content;
  const left = present([plan["left-0"], plan["left-1"], plan["left-2"]]);
  const under = present([plan["under-0"], plan["under-1"]]);
  const leftStory = (a: Article, i: number) =>
    i < 2 ? <SideColumnStory key={a.id} article={a} /> : <TextStory key={a.id} article={a} />;
  return (
    <BalanceColumns
      // Its own instance per layout, so switching layouts balances afresh (BalanceColumns' note on keys)
      key="i"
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
          {/* Its photo is pinned to the screen: full size on tablets, as the newsletter box's */}
          <div data-bare className={UNZOOM_IMAGES}>
            <GetInvolvedPromo id="home-get-involved" photo={getInvolvedPhoto} />
          </div>
        </div>
      </div>
    </BalanceColumns>
  );
}

/**
 * II: the big picture (2026-12-02, first draft). Two columns. Left, three
 * quarters of the page, like a print front's lead package: the lead's photo
 * across it with its headline set on the photo and its deck (kicker,
 * summary, byline) under it; then two columns of thirds (2026-12-02):
 * the first third holds a voice piece (a size up, set as a quote), a photo
 * story and the Get involved ad; the last two hold two photo stories side by side
 * over the print edition (the page's middle). Right: a photo story, a
 * compact Most Read, the newsletter box, a voice piece and a photo story.
 */
function LayoutII({ content }: { content: HomeTopContent }) {
  const { plan, mostRead, printIssue, newsletterPhoto, getInvolvedPhoto } = content;
  const pair = present([plan["pair-0"], plan["pair-1"]]);
  /** A photo slot's story; a headline if no photo story was left to fill it */
  const photoSlot = (a: Article) =>
    a.image ? (
      <PhotoStory key={a.id} article={a} sizes="300px" flex={STORY_FLEX} />
    ) : (
      <TextStory key={a.id} article={a} />
    );
  return (
    <BalanceColumns key="ii" when={SIDE_BY_SIDE} className="grid grid-cols-[minmax(0,3fr)_minmax(0,1fr)] gap-x-6">
      <div data-balance-col suppressHydrationWarning className={stack}>
        {plan.lead && (
          <WideLeadStory article={plan.lead} sizes={LEAD_SIZES} flex={WIDE_LEAD_FLEX} fold={WIDE_LEAD_FOLD} />
        )}
        <div className={THIRDS}>
          <div className={stack}>
            {plan.quote && <TextStory article={plan.quote} large />}
            {plan["first-photo"] && photoSlot(plan["first-photo"])}
            {/* Its photo is pinned to the screen: full size on tablets, as the
                newsletter box's. It takes the third's spare height when the
                print edition beside it runs longer (2026-12-02), its words
                staying centred on the photo, so the third ends level */}
            <div data-bare className={`flex flex-1 flex-col ${UNZOOM_IMAGES}`}>
              <GetInvolvedPromo id="home-get-involved" photo={getInvolvedPhoto} className="flex-1" />
            </div>
          </div>
          <div className={`col-span-2 ${stack}`}>
            {pair.length > 0 && <div className={HALVES}>{pair.map(photoSlot)}</div>}
            {printIssue && (
              // Full size on tablets: the page turn's canvas is placed by
              // measurement, which a zoom would throw off
              <div data-bare className={UNZOOM}>
                <InPrint id="home-print" issue={printIssue} />
              </div>
            )}
          </div>
        </div>
      </div>
      <div data-balance-col suppressHydrationWarning className={`flex flex-col ${colRule}`}>
        <div className={stack}>
          {plan["rail-0"] && <SideColumnStory article={plan["rail-0"]} />}
          <div data-bare>
            <MostRead id="home-most-read" articles={mostRead} compact />
          </div>
          {/* Wrapped so the stack's gap sits outside the photo box; its
              pinned photo keeps full size on tablets (see Layout I) */}
          <div data-bare className={UNZOOM_IMAGES}>
            <NewsletterSignup photo={newsletterPhoto} />
          </div>
          {/* A voice piece, set as a quote (TextStory), when the top's
              stories include one; else the newest headline left */}
          {plan["rail-1"] && <TextStory article={plan["rail-1"]} />}
          {plan["rail-2"] && <SideColumnStory article={plan["rail-2"]} />}
        </div>
      </div>
    </BalanceColumns>
  );
}

const DESKTOP = { i: LayoutI, ii: LayoutII } as const;

/** Phones' pair: the stories Layout I sets side by side under its lead */
const PAIR_KEYS = ["under-0", "under-1"];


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
 * Phones, the same whichever layout computers show (Anthony, 2026-12-02:
 * from Layout I's slots, `phonePlan`), in order of rank (2026-12-01):
 * the lead(s); two photo stories side by side (the pair under the lead on
 * a computer); one photo story across the page with its summary; a voice
 * piece (lib/opinionVoice.ts: a red quote mark, italic); the newsletter
 * box; Most Read (compact); another photo story across the page (only a
 * story with a photo fills it); a second voice piece, so Most Read isn't
 * next to the print edition; the print edition (2026-12-02); the Get
 * involved ad, edge to edge (GetInvolvedPromo, 2026-12-02). Phones skip
 * the stories left over. A pair needs two
 * stories with photos (the layout's pair, then any others); without them
 * the stories move down a rank.
 */
function CompactTop({ content }: { content: HomeTopContent }) {
  // Layout I's slots, whatever computers show (lib/homeTop.ts)
  const { phonePlan: plan, mostRead, printIssue, newsletterPhoto, getInvolvedPhoto } = content;
  const leads = present([plan.lead]);
  const used = new Set(leads.map((a) => String(a.id)));
  const rest = present(Object.values(plan)).filter((a) => !used.has(String(a.id)));
  const take = (a: Article | undefined) => {
    if (a) used.add(String(a.id));
    return a;
  };
  const withPhoto = (a: Article | undefined): a is Article => Boolean(a?.image) && !used.has(String(a!.id));
  const pairPick = present(PAIR_KEYS.map((k) => plan[k])).filter(withPhoto);
  for (const a of rest) if (pairPick.length < 2 && withPhoto(a) && !pairPick.includes(a)) pairPick.push(a);
  const pair = pairPick.length === 2 ? pairPick.map((a) => take(a)!) : [];
  const feature = take(rest.find(withPhoto));
  const secondFeature = take(rest.find(withPhoto));
  const [voiceAbove, voiceBelow] = rest.filter((a) => !used.has(String(a.id)) && isVoicePiece(a));
  return (
    <div className={stack}>
      {leads.map((a) => (
        <LeadStory key={a.id} article={a} sizes={LEAD_SIZES} />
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
      {printIssue && (
        <div data-bare>
          <InPrint id="home-print-compact" issue={printIssue} />
        </div>
      )}
      {/* The Get involved ad, under the print edition (2026-12-02); edge to
          edge, as the newsletter box above */}
      <div data-bare>
        <GetInvolvedPromo
          id="home-get-involved-compact"
          photo={getInvolvedPhoto}
          className="mx-[calc(50%_-_50vw)]"
        />
      </div>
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
