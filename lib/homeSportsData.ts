import type { Payload } from 'payload'
import type { Article as ComponentArticle, GameResult, GameTeam } from '@/components/FrontPage/types'
import { RPI_FALLBACK } from '@/components/Sports/Scoreboard/results'
import { formatArticle } from '@/utils/formatArticle'
import type { SportSchedule } from '@/lib/schedule'
import { SPORTS_GAME_SELECT, loadSportsPage } from '@/lib/sportsPage'
import { planHomeSports } from '@/lib/homeSports'

/** Newest Sports stories to fill from: as many as /sports itself reads */
const POOL_SIZE = 30

export type HomeSportsContent = {
  lead: ComponentArticle | null
  /** The lead's game(s), when the Sports Layout's scoreboard switch is on and it has any */
  games: GameResult[]
  /** Day the lead's game was played, if the editor entered one for this story */
  gameDate: string | null
  /** The lead's title box overlaps its photo on computers (Sports Layout switch) */
  titleOverlay: boolean
  headlines: ComponentArticle[]
  rpiTeam: GameTeam
  /** RPI's recent finals and next games, for the score strip; empty when it's switched off or the feed failed */
  schedule: SportSchedule[]
}

/**
 * Everything the homepage's Sports block shows: the top of /sports (score
 * strip, lead with its scoreboard, Headlines), less any story `above` (the
 * homepage's top) already shows. Uses /sports's own loader, so the standings
 * and schedule come from the same hour-long cache.
 */
export async function loadHomeSports(payload: Payload, above: Iterable<number | string>): Promise<HomeSportsContent> {
  const [page, recent] = await Promise.all([
    loadSportsPage(payload),
    payload.find({
      collection: 'articles',
      where: { and: [{ section: { equals: 'sports' } }, { _status: { equals: 'published' } }] },
      sort: '-publishedDate',
      limit: POOL_SIZE,
      depth: 1,
      select: {
        title: true,
        slug: true,
        subdeck: true,
        featuredImage: true,
        section: true,
        kicker: true,
        publishedDate: true,
        createdAt: true,
        authors: true,
        writeInAuthors: true,
        isFollytechnic: true,
        ...SPORTS_GAME_SELECT,
      },
    }),
  ])
  const articles = recent.docs.map((doc) => formatArticle(doc)).filter((a): a is ComponentArticle => Boolean(a))
  const { lead, headlines } = planHomeSports(
    articles,
    {
      lead: page.pinnedLead,
      belowLead: page.pinnedBelowLead,
      belowLead2: page.pinnedBelowLead2,
      headlines: page.pinnedHeadlines,
      featured: page.pinnedFeatured,
    },
    new Set([...above].map(String)),
  )
  const scoreboardDate = page.scoreboardDate
  return {
    lead,
    games: page.showScoreboard ? lead?.games ?? [] : [],
    // Only for the story it was entered for, never one that took its place
    gameDate: scoreboardDate && lead && String(scoreboardDate.articleId) === String(lead.id) ? scoreboardDate.date : null,
    titleOverlay: page.leadTitleOverlay,
    headlines,
    rpiTeam: page.rpiTeam ?? RPI_FALLBACK,
    schedule: page.schedule,
  }
}
