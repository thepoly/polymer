# The homepage

The homepage is being rebuilt for the December launch. Its new shape, top to
bottom:

1. **The top**: recent and highlighted stories from every section. Not
   rebuilt yet; for now it is still the old skeleton the Homepage Layout
   editor picks (Aries, Gemini or the custom grid).
2. **News**, **Sports**, **Features**, **Opinion**: one block each, in that
   order (all four built as of 2026-11-29; the old `SectionBlock` is gone).
   News has its own homepage pins; Sports and Features each show the top of
   their section page, run from that section's own layout editor; Opinion
   shows its newest stories and the Opinion Layout's Opinion's Choice.

Nothing appears twice: each section's block skips every story the top
shows. The route is [`app/(frontend)/page.tsx`](../app/(frontend)/page.tsx)
(`renderSections`). The sections are 36px apart on computers, 32px on
tablets and 40px on phones (the same space above News, under the top). Each block opens with the shared heading
[`HomeSectionHeading`](../components/FrontPage/HomeSectionHeading.tsx): the
section's name in the serif (medium weight: 44px on tablets and computers, 40px on
phones; kept compact so a block's heading and lead fit on a laptop screen) on a 3px red bar, with a chevron at the far end; the whole heading
links to the section. It's the Student Government nameplates' style without
their kicker, larger and a weight lighter, so a section heading outranks the
boxes inside it. On phones (below 640px) the bar runs edge to edge, like the
lead photo under it.

## News

One band, kept short on purpose
([`components/FrontPage/HomeNews.tsx`](../components/FrontPage/HomeNews.tsx)):

| Part | What it shows |
| --- | --- |
| Lead | A News story with its photo, kicker, headline and byline under it (`NewsLead`, as on `/news`, without first-screen priority) |
| Stories | Up to two more News stories: kicker, headline, byline, summary. Computers show both, the first with its photo above and the second text only. Tablets and phones show only the first, as text (the lead is the block's one photo there) |
| Student Government | The Senate and Executive Board boxes from `/news` with their summaries, two entries each at most, or the one article a box is pinned to in the News Layout editor |

- **Computers:** one band, the three side by side (5 : 3 : 4) between thin
  rules, ending on one line
  ([`BalanceColumns`](fit-text.md#three-or-more-columns-opinion),
  three-column mode). The lead photo (16:9 to square) and the first story's
  photo (16:9 to 4:5) change height; the stories' summaries go if their
  column still runs long. The Student Government summaries always stay
  (`StudentGovColumn`'s `keepSummaries`), so on a small laptop the other
  columns grow to meet that column.
- **Tablets:** the lead large on the left with the first story under it as
  text (kicker, headline, byline, summary), and the two Student Government
  boxes stacked on the right.
- **Phones:** the lead, the first story as text (headline and byline), then
  the boxes.

### Which stories

The rules are in [`lib/homeNews.ts`](../lib/homeNews.ts), loaded by
[`lib/homeNewsData.ts`](../lib/homeNewsData.ts), with tests in
`tests/lib/homeNews.test.ts`.

- **Every slot fills itself.** The lead and each story take the newest
  published News stories that aren't in the top or the Student Government
  boxes, stories with a photo first.
- **Editors can pin** a News story to the lead or either story in the Homepage
  Layout editor (the News panel under Section Layouts).
- **A pin expires.** It holds while its story is within **14 days** of the
  newest News story (`HOME_NEWS_PIN_STALE_DAYS`), then its slot fills itself
  again. It's measured from the newest story, not from today, so pins don't
  all lapse over a break. A pin is also ignored if the story is unpublished,
  isn't a News story, is already in the top, or is pinned to an earlier slot.
  The editor marks each ignored pin and says why.
- **Pins claim their stories first**, so the Student Government boxes skip a
  pinned story. The boxes follow the News Layout editor (order, pinned
  article or timeline); a box's own pinned article falls back to its
  timeline if the homepage already shows it.

Pins are stored in the `layout` document's `sectionLayouts.news.pinnedArticles`
(JSON, so no migration) as `[lead, story 1, story 2]`, with 0 for a
slot that fills itself. That's the array the editor already saved for the
old News section block, so saving, dragging between slots and dragging back
to the pool work as before; older pins saved there by the old block are read
as News block pins and expire by the same rule (a fourth entry, from when
the block had three cards, is ignored).

The Student Government boxes are loaded by
[`lib/studentGovBoxes.ts`](../lib/studentGovBoxes.ts), shared with `/news`.

## Sports

The top of `/sports`, under the section title
([`components/FrontPage/HomeSports.tsx`](../components/FrontPage/HomeSports.tsx)):

| Part | What it shows |
| --- | --- |
| Score strip | RPI's latest finals and next games per sport, as at the top of `/sports` (`SportsScoreStrip`), hung from the title's red bar; edge to edge on phones, like the bar |
| Lead | The `/sports` lead (`SportsLeadStory`): its scoreboard, 16:9 photo and title |
| Headlines | The three `/sports` Headlines stories stacked (`HeadlineRow`): photo left; headline, summary, sport, byline and date right |

Computers put the lead and the three Headlines side by side in equal
columns, as `/sports` does; tablets and phones put the first two Headlines
under the lead (the third is left out there).

**Which stories.** The same as `/sports`: the Sports Layout editor's lead
and Headlines pins, and the newest stories (photo first) for empty slots,
never one pinned elsewhere on `/sports`. The Sports Layout's switches carry
over too: the scores banner, the scoreboard over the lead, its date played
and the title overlapping the photo. The one difference: a story the
homepage's top already shows is skipped, pinned or not, and the next newest
takes its place, so the homepage can differ from `/sports` there. The rules
are in [`lib/homeSports.ts`](../lib/homeSports.ts) (tests in
`tests/lib/homeSports.test.ts`), loaded by
[`lib/homeSportsData.ts`](../lib/homeSportsData.ts) through `/sports`'s own
`loadSportsPage`, so the standings and schedule come from the same
hour-long cache.

There are no homepage pins for Sports: the Homepage Layout editor's Sports
panel links to the Sports Layout editor instead. Old Sports pins saved there
(`sectionLayouts.sports`) are no longer read.

## Features

The top of `/features` without its pitch
([`components/FrontPage/HomeFeatures.tsx`](../components/FrontPage/HomeFeatures.tsx),
the same look as `TopStories` in `components/Features/FeaturesFront.tsx`):

| Part | What it shows |
| --- | --- |
| Cover | In the middle: its photo, section, headline, summary and byline, centred. The headline is 32px on computers, a step under `/features`'s 38px, so the whole block fits a laptop screen |
| Left | The two newest stories with photos after the cover, photo above headline |
| Right | The next four, listed with small square photos, bylines (no dates) and two-line summaries. Computers only |

- **Computers:** three columns between thin rules (1 : 2 : 1), ending on one
  line ([`BalanceColumns`](fit-text.md#three-or-more-columns-opinion),
  three-column mode). The cover and left photos change height (16:9 to 5:4),
  and the right column's summaries go if it still runs long (on a small
  laptop they usually do). `/features` fills that column's slack with its
  pitch instead.
- **Tablets:** the cover across the page, the two photo stories side by side
  under it.
- **Phones:** the cover, then the two as a list with thumbnails.

**Which stories.** The cover follows the Features Layout editor's cover pin
by `/features`'s rule: it holds while the story has a photo and is within 42
days of the newest Features story; otherwise the newest story with a photo.
Then the two newest photo stories, then the next four, from the year before
the newest story. A story the homepage's top already shows is skipped, the
pinned cover too. `/features` also sets aside its film reel's stories and
pinned section leads before filling its top; the homepage has neither, so
its list can name a story `/features` shows further down. No story with a
photo in the window means no block. The rules are in
[`lib/homeFeatures.ts`](../lib/homeFeatures.ts) (tests in
`tests/lib/homeFeatures.test.ts`), loaded by
[`lib/homeFeaturesData.ts`](../lib/homeFeaturesData.ts) with `/features`'s
own story query (`FEATURES_STORY_SELECT`, `FEATURES_POPULATE` in
`lib/featuresFront.ts`).

As with Sports, there are no homepage pins for Features: the Homepage Layout
editor's Features panel links to the Features Layout editor. Old Features
pins saved there (`sectionLayouts.features`) are no longer read.

## Opinion

The newest opinion stories
([`components/FrontPage/HomeOpinion.tsx`](../components/FrontPage/HomeOpinion.tsx)),
with `/opinion`'s own cards (`components/Opinion/OpinionCard.tsx`) and
Opinion's Choice (`components/Opinion/EditorsChoice.tsx`):

| Part | What it shows |
| --- | --- |
| Lead | The newest opinion story with a photo: its photo, the opinion type in red, a larger headline, byline with date and summary |
| Stories | The next two newest stories, photo or not: type, headline, byline, summary, no photos. Phones show the first only |
| Opinion's Choice | The editors' picks, with the label and frame style chosen in the Opinion Layout editor |

- **Tablets and computers:** two columns between a thin rule, the lead on
  the left (three fifths), the stories and Opinion's Choice stacked on the
  right, ending on one line (`BalanceColumns` from 768px: the lead's photo
  changes height, 16:9 to 4:5, and summaries go from a column still far too
  long).
- **Phones:** the lead, one story, then Opinion's Choice.

**Which stories.** The lead is always the newest opinion story that has a
photo, and the two stories beside it are the newest of the rest, so a newer
story without a photo sits beside an older lead. If none of the 30 newest
has a photo, the newest leads without one. The Opinion Layout's column pins
and IMG switches don't apply here (they run `/opinion` only). Opinion's
Choice is the editors' picks, kept out of the lead and stories. A story the
homepage's top already shows is skipped and the next newest takes its
place; a skipped Opinion's Choice pick is just left out. The rules are in
[`lib/homeOpinion.ts`](../lib/homeOpinion.ts) (tests in
`tests/lib/homeOpinion.test.ts`), loaded by
[`lib/homeOpinionData.ts`](../lib/homeOpinionData.ts).

No homepage pins: the Homepage Layout editor's Opinion panel links to the
Opinion Layout editor. Old Opinion pins saved there (`sectionLayouts.opinion`)
are no longer read.
