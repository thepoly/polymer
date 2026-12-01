import React from "react";
import type { Payload } from "payload";
import HomeNews from "./HomeNews";
import HomeSports from "./HomeSports";
import HomeFeatures from "./HomeFeatures";
import HomeOpinion from "./HomeOpinion";
import { loadHomeNews } from "@/lib/homeNewsData";
import { loadHomeSports } from "@/lib/homeSportsData";
import { loadHomeFeatures } from "@/lib/homeFeaturesData";
import { loadHomeOpinion } from "@/lib/homeOpinionData";
import type { readHomeNewsPins } from "@/lib/homeNews";

/**
 * The sections under the homepage's top, in order: News, Sports, Features,
 * Opinion, each its own block (see docs/homepage.md). `above` is every story
 * the top shows, so none appears twice. A block that fails to load is left
 * out rather than failing the homepage.
 */
export default async function HomeSections({
  payload,
  above,
  newsPins,
}: {
  payload: Payload;
  above: ReadonlySet<string>;
  newsPins: ReturnType<typeof readHomeNewsPins>;
}) {
  const leftOut = (block: string) => (err: Error) => {
    console.warn(`[home] ${block} block: ${err.message}`);
    return null;
  };
  const [news, sports, features, opinion] = await Promise.all([
    loadHomeNews(payload, { pins: newsPins, above }).catch(leftOut("News")),
    loadHomeSports(payload, above).catch(leftOut("Sports")),
    loadHomeFeatures(payload, above).catch(leftOut("Features")),
    loadHomeOpinion(payload, above).catch(leftOut("Opinion")),
  ]);
  return (
    <div className="relative z-[0] mt-10 flex flex-col gap-[27px] md:mt-8 md:gap-[21px] lg:mt-9 lg:gap-6">
      {news && <HomeNews content={news} />}
      {sports && <HomeSports content={sports} />}
      {features && <HomeFeatures content={features} />}
      {opinion && <HomeOpinion content={opinion} />}
    </div>
  );
}
