import React from "react";
import SportsScoreStrip from "@/components/Sports/SportsScoreStrip";
import { HeadlineRow, SportsLeadStory } from "@/components/Sports/SportsSectionPage";
import type { HomeSportsContent } from "@/lib/homeSportsData";
import HomeSectionHeading from "./HomeSectionHeading";

/** Headlines shown under the lead on tablets and phones; computers show all three beside it */
const TABLET_HEADLINES = 2;

/**
 * The homepage's Sports block: the top of /sports. The score strip (RPI's
 * latest finals and next games) hangs from the section title's red bar; under
 * it, the lead with its scoreboard and photo, and the three Headlines stories
 * stacked beside it, photo left, as on /sports. What shows, and the
 * scoreboard and strip switches, come from the Sports Layout editor (see
 * lib/homeSports.ts).
 *
 * Computers: lead and the three Headlines side by side in equal columns, as
 * on /sports. Tablets and phones: the lead, then two Headlines under it.
 */
export default function HomeSports({ content }: { content: HomeSportsContent }) {
  const { lead, games, gameDate, titleOverlay, headlines, rpiTeam, schedule } = content;
  if (!lead && headlines.length === 0) return null;
  const hasStrip = schedule.length > 0;

  return (
    <section data-section="sports" aria-labelledby="home-sports-heading">
      <HomeSectionHeading id="home-sports-heading" title="Sports" href="/sports" flush={hasStrip} />
      {hasStrip && (
        // Edge to edge on phones, like the title's bar above it
        <SportsScoreStrip schedule={schedule} rpiTeam={rpiTeam} edgeClassName="-mx-4 mb-5 sm:mx-0 md:mb-6" />
      )}
      <div className="flex flex-col gap-8 lg:grid lg:grid-cols-2 lg:gap-x-[clamp(16px,2vw,28px)] lg:gap-y-0">
        {lead && (
          <SportsLeadStory
            article={lead}
            games={games}
            gameDate={gameDate}
            titleOverlay={titleOverlay}
            rpiTeam={rpiTeam}
            belowFold
          />
        )}
        {headlines.length > 0 && (
          <div className="lg:border-l lg:border-rule lg:pl-6">
            <h3 className="sr-only">More Sports</h3>
            <div className="divide-y divide-rule">
              {headlines.map((article, i) => (
                <HeadlineRow
                  key={article.id}
                  article={article}
                  // Under the lead (tablets and phones) only two show; the
                  // second then ends the list, so it loses its bottom padding
                  className={
                    headlines.length > TABLET_HEADLINES
                      ? i >= TABLET_HEADLINES
                        ? "max-lg:hidden"
                        : i === TABLET_HEADLINES - 1
                          ? "max-lg:pb-0"
                          : ""
                      : ""
                  }
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
