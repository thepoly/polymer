import { SUMMARY_CLASS } from "@/components/summaryClass";
import React from "react";
import Image from "next/image";
import TransitionLink from "@/components/TransitionLink";
import BalanceColumns from "@/components/BalanceColumns";
import { Byline } from "@/components/FrontPage/Byline";
import { Credit, Kicker, credit, labelOf } from "@/components/Features/FeaturesFront";
import { getArticleUrl } from "@/utils/getArticleUrl";
import { shortDate } from "@/utils/articleDates";
import type { HomeFeaturesContent, HomeFeaturesStory } from "@/lib/homeFeaturesData";
import HomeSectionHeading from "./HomeSectionHeading";

const focus = "focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2";
const dateOf = (s: HomeFeaturesStory) => shortDate(s.publishedDate || s.isoDate);

/**
 * How wide and tall the cover's and the left stories' photos may go while the
 * three columns are levelled on computers (width ÷ height): 16:9 to 5:4
 */
const PHOTO_FLEX = "1.7778,1.25";

/**
 * The homepage's Features block: the top of /features without its pitch
 * (rules in lib/homeFeatures.ts; same look as TopStories in
 * components/Features/FeaturesFront.tsx).
 *
 * - Computers: three columns with thin rules between them. The cover in the
 *   middle (photo, section, headline, summary, byline, centred); the two
 *   newest photo stories on the left, photo above headline; the next few
 *   listed on the right with small square photos and short summaries. The
 *   three are levelled to end on one line (BalanceColumns, three-column
 *   mode): the photos change height, and the list's summaries go if it
 *   still runs long. /features fills the same space with its pitch.
 * - Tablets: the cover across the page, the two photo stories side by side
 *   under it. Phones: the cover, then the two as a list with thumbnails.
 *   The right column's list is for computers only.
 */
export default function HomeFeatures({ content }: { content: HomeFeaturesContent }) {
  const { cover, left, right } = content;
  if (!cover?.image) return null;
  const label = labelOf(cover);

  return (
    <section data-section="features" aria-labelledby="home-features-heading">
      <HomeSectionHeading id="home-features-heading" title="Features" href="/features" />
      <BalanceColumns
        when="(min-width: 1024px)"
        className="grid grid-cols-1 gap-y-6 md:grid-cols-2 md:gap-x-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_minmax(0,1fr)] lg:gap-x-0"
      >
        {/* The cover, in the middle */}
        <article data-balance-col suppressHydrationWarning className="md:col-span-2 lg:col-span-1 lg:col-start-2 lg:row-start-1 lg:flex lg:flex-col lg:border-x lg:border-rule lg:px-6">
          <TransitionLink href={getArticleUrl(cover)} tabIndex={-1} aria-hidden="true" className="block">
            <div data-balance-flex={PHOTO_FLEX} suppressHydrationWarning className="relative -mx-4 aspect-[3/2] overflow-hidden bg-rule sm:mx-0 lg:w-full" style={{ height: "var(--balance-h, auto)" }}>
              <Image
                src={cover.imageFull || cover.image}
                alt=""
                fill
                sizes="(max-width: 1023px) 100vw, 640px"
                className="object-cover"
                style={cover.imageFocus ? { objectPosition: cover.imageFocus } : undefined}
              />
            </div>
          </TransitionLink>
          {cover.imagePhotographer && <Credit>{credit(cover.imagePhotographer)}</Credit>}
          <TransitionLink href={getArticleUrl(cover)} className={`group mt-2 block text-center ${focus}`}>
            {label && <Kicker>{label}</Kicker>}
            <h3 className="mx-auto mt-2 max-w-[24ch] text-balance font-copy text-[30px] font-normal leading-[1.1] tracking-[-0.015em] text-text-main transition-colors group-hover:text-accent md:text-[36px] lg:text-[38px]">
              {cover.richTitle || cover.title}
            </h3>
            {cover.excerpt && (
              <p className={`mx-auto mt-3 max-w-[56ch] ${SUMMARY_CLASS} text-[15px] leading-[1.5] md:text-[16px]`}>{cover.excerpt}</p>
            )}
            <Byline authors={cover.authorLinks} date={dateOf(cover)} size="md" margin="mt-3" className="text-center" />
          </TransitionLink>
        </article>

        {/* Left: the two newest with photos, each photo above its headline
            (phones: a list, the photo on the right) */}
        {left.length > 0 && (
          <ul data-balance-col suppressHydrationWarning className="md:col-span-2 md:grid md:grid-cols-2 md:gap-x-8 lg:col-span-1 lg:col-start-1 lg:row-start-1 lg:flex lg:flex-col lg:pr-6">
            {left.map((s) => (
              <li key={s.id} className="border-b border-rule py-4 first:pt-0 last:border-b-0 last:pb-0 md:border-b-0 md:py-0 lg:[&+li]:mt-6">
                <TransitionLink href={getArticleUrl(s)} className={`group flex flex-row-reverse items-start gap-4 md:block ${focus}`}>
                  {s.image && (
                    <div data-balance-flex={PHOTO_FLEX} suppressHydrationWarning className="relative aspect-[3/2] w-[112px] shrink-0 overflow-hidden bg-rule md:w-auto lg:w-full" style={{ height: "var(--balance-h, auto)" }}>
                      <Image
                        src={s.image}
                        alt={s.imageTitle || ""}
                        fill
                        sizes="(max-width: 767px) 112px, (max-width: 1023px) 50vw, 320px"
                        className="object-cover"
                        style={s.imageFocus ? { objectPosition: s.imageFocus } : undefined}
                      />
                    </div>
                  )}
                  <div className="min-w-0 flex-1 md:mt-3">
                    <h3 className="font-copy text-[20px] font-normal leading-[1.15] text-text-main transition-colors group-hover:text-accent md:text-[22px]">
                      {s.richTitle || s.title}
                    </h3>
                    <Byline authors={s.authorLinks} date={dateOf(s)} size="sm" margin="mt-1.5" />
                  </div>
                </TransitionLink>
              </li>
            ))}
          </ul>
        )}

        {/* Right (computers only): the next few, listed, each with a small
            square photo; no dates, so bylines stay on one line */}
        {right.length > 0 && (
          <ul data-balance-col suppressHydrationWarning className="hidden lg:col-start-3 lg:row-start-1 lg:flex lg:flex-col lg:pl-6">
            {right.map((s) => (
              <li key={s.id} className="border-b border-rule py-3 first:pt-0 last:border-b-0 last:pb-0">
                <TransitionLink href={getArticleUrl(s)} className={`group flex items-start gap-3 ${focus}`}>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-copy text-[18px] font-normal leading-[1.2] text-text-main transition-colors group-hover:text-accent">
                      {s.richTitle || s.title}
                    </h3>
                    <Byline authors={s.authorLinks} size="sm" margin="mt-1" />
                    {s.excerpt && (
                      <p data-balance-trim className={`mt-1.5 ${SUMMARY_CLASS} text-[13px] leading-[1.45] line-clamp-2`}>{s.excerpt}</p>
                    )}
                  </div>
                  {s.image && (
                    <div className="relative aspect-square w-[60px] shrink-0 overflow-hidden bg-rule">
                      <Image
                        src={s.image}
                        alt=""
                        fill
                        sizes="60px"
                        className="object-cover"
                        style={s.imageFocus ? { objectPosition: s.imageFocus } : undefined}
                      />
                    </div>
                  )}
                </TransitionLink>
              </li>
            ))}
          </ul>
        )}
      </BalanceColumns>
    </section>
  );
}
