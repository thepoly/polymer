# The homepage

The homepage is being rebuilt for the December launch. Its new shape, top to
bottom:

1. **The top**: recent and highlighted stories from every section, in
   Layout I (see [The top](#the-top) below). The old zodiac skeletons
   (Aries, Taurus, Gemini), the custom grid and the first Layouts II to IV
   were removed on 2026-12-02; a new Layout II (first draft the same day)
   is being tried on the dev server.
2. **News**, **Sports**, **Features**, **Opinion**: one block each, in that
   order (all four built as of 2026-11-29; the old `SectionBlock` is gone).
   News has its own homepage pins; Sports and Features each show the top of
   their section page, run from that section's own layout editor; Opinion
   shows its newest stories and the Opinion Layout's Opinion's Choice.

Nothing appears twice: each section's block skips every story the top
shows. The route is [`app/(frontend)/page.tsx`](../app/(frontend)/page.tsx)
(`HomeSections`). The sections are 36px apart on computers, 32px on
tablets and 40px on phones (the same space above News, under the top). Each block opens with the shared heading
[`HomeSectionHeading`](../components/FrontPage/HomeSectionHeading.tsx): the
section's name in the serif (medium weight: 44px on tablets and computers, 40px on
phones; kept compact so a block's heading and lead fit on a laptop screen) on a 3px red bar, with a chevron at the far end; the whole heading
links to the section. It's the Student Government nameplates' style without
their kicker, larger and a weight lighter, so a section heading outranks the
boxes inside it. On phones (below 640px) the bar runs edge to edge, like the
lead photo under it.

## The top

`/` shows Layout I (`HOME_TOP_DEFAULT_LAYOUT`). Layouts are listed in
`lib/homeTop.ts` (`HOME_TOP_LAYOUTS`): I and II (a first draft,
2026-12-02). A dev server shows a corner switcher on the
homepage (`TempLayoutPicker`, `/?top=<layout>`), kept on purpose so layouts
are switched there rather than in the admin; production always shows the
default and never reads the query.

**Layouts** ([`lib/homeTop.ts`](../lib/homeTop.ts), drawn by
[`components/FrontPage/top/HomeTop.tsx`](../components/FrontPage/top/HomeTop.tsx)).
They share their parts on purpose: the story cards
(`components/FrontPage/top/TopStory.tsx`), and Most Read in the right-hand
rail. What changes is the arrangement of the stories:

| Layout | For | Computers |
| --- | --- | --- |
| I | Everyday (Daily Bruin style) | Three columns. Middle: the lead's kicker and headline over its photo (as tall as square), summary, byline, then two photo stories side by side (photo above kicker, headline, byline and summary), then the print edition with no visible heading (compact: smaller card type, arrows inside the pages; phones get it at the end of the top). Left: a photo story, the newsletter box (on the Get involved photo; see below), a photo story, then a headline (shown without its photo). Right: a compact Most Read (smaller headlines, grey numbers, no kickers) at the top, two photo stories, a headline (shown without its photo), then the Get involved ad (`GetInvolvedPromo`, 2026-12-02: the newsletter box's look, short, about 123px: a window onto the Get involved page's own photo at that page's positions, dark tint, "Get involved / Join The Poly / Come to a meeting", the whole box a link to /get-involved, which opens that page at its top, scrolls to "Come to a meeting." and waves it, as the masthead's Advertise and Submit links do: `GuidedScrollLink`). Photos in the outer columns and under the lead may go as tall as square so the three columns end together |
| II | The big picture (first draft, 2026-12-02) | Two columns, three quarters and a quarter. Left: the lead's photo across the column (from 3:2 down to 2.4:1, held by the fold so the photo, and so the headline on it, ends on the first screen; on computers a CSS cap, `FOLD_BACKSTOP` in `TopStory.tsx`, holds it there too should the script not run), with the lead's 42px headline set on the photo in white over a dark fade at its foot (the only thing on the photo, 2026-12-02); under the photo the lead's deck: kicker and summary across two thirds, byline in the last (one line when there's no summary); then two columns of thirds: down the first third a voice piece (headline a size up, 22px, set as a quote; `quote`, a voice slot), a photo story and the Get involved ad (the headline that sat over the ad was removed 2026-12-02; the ad takes the third's spare height when the print edition beside it runs longer, its words centred, so the third ends level); across the other two, two photo stories side by side over the print edition (the middle of the page). The lead's deck stays with the photo because a first try set it in one third beside other cards, where it looked orphaned from its headline (2026-12-02). Right: a photo story, a compact Most Read, the newsletter box, a voice piece (red quote mark, italic, no photo), then a photo story. The thirds are equal, with the rule centred in each gap (`THIRDS` and `HALVES` in `TopStory.tsx`), so the pair lines up with the deck's byline third |

**Phones are the same in every layout** (Anthony, 2026-12-02): they always
get Layout I's phone arrangement (below), from Layout I's slots
(`phonePlan`, `HOME_TOP_PHONE_LAYOUT`). A layout only changes computers and
tablets. So every layout arranges the nine stories Layout I picks
(`planHomeTopForWidths` in `lib/homeTop.ts`), in any mix of photo and text
slots, and never shows others; the section blocks under the top skip those
nine at every width (tested in `tests/lib/homeTop.test.ts`). Layout II has
eight slots, so on computers the last of the nine it fills is left out of
the top (and, like the others, out of the section blocks): it shows on
phones only. A
voice slot (II has two: the first third's `quote`, then the rail's under
the newsletter box) takes the newest voice piece among those nine, else the
newest story left; it never reaches past them.

Columns end on one line (`BalanceColumns`): photos change height, rail
summaries show when there's room, and story summaries go when a column runs
long; the lead keeps its summary. The lead's photo also gives way so its
headline is on the first screen (`data-balance-fold`).

### Layout I at every width (final, 2026-12-02)

- **Computers (1024px and up):** the three columns in the table above.
- **Tablets (768 to 1023px):** the same three columns, shrunk to fit. The
  top is laid out at the 976px a 1024px window gives it, then CSS `zoom`
  scales it to the window (`components/FrontPage/top/TabletZoom.tsx`, about
  0.74 on an iPad mini, 0.79 on an iPad Air). Tailwind's spacing is set in
  px inside it (`--spacing: 4px`), because Safari doesn't zoom rem lengths;
  `BalanceColumns` converts what it measures back to CSS px under a zoom.
  The newsletter box's pinned photo and the print edition opt out of the
  zoom (both are placed by measurement). The section blocks below aren't
  zoomed. The top starts 28px under the date bar, the bar's own height.
- **Phones (below 768px):** one column, in this order: the lead; two photo
  stories side by side (the layout's pair under the lead, else the first
  two with photos); a photo story across the page with its summary; a
  voice piece; the newsletter box (edge to edge); Most Read (compact);
  another photo story across the page (only a story with a photo fills
  it); a second voice piece, so Most Read isn't next to the print edition;
  the print edition; the Get involved ad (edge to edge, 2026-12-02). A slot with no fitting story is skipped, and phones
  skip the stories left over (they aren't in the section blocks either).
  The lead photo starts 14px under the date bar, half the bar's height.
  Phone type is a size up from the computer cards (kickers 14px, lead
  30px, pair headlines 19px, photo stories 22px, voice pieces 21px,
  bylines 14px, Most Read 19px with 24px numbers).

Each width gets its own copy of the top,
CSS-hidden at the others; the lead photo has the same `sizes` in both so it
loads once.

**Voice pieces** ([`lib/opinionVoice.ts`](../lib/opinionVoice.ts)): opinion
pieces in one writer's or the board's voice (Column, Opinion, Staff
Editorial, Editorial Notebook, Editor's Notebook, Letter to the Editor,
Endorsement). Every text-only story card in the top sets one with a large
red opening quote mark beside it and an italic headline, at every width
(48px of type's worth on computers and tablets, 56px on phones; drawn as an
SVG, since iOS swapped the typed glyph). Top Hat, candidate profiles, the
Poly's recommendations, Derby, Other and More never get it, and photo
cards, leads, rail stories and Most Read keep their usual look. Kickers are
always the story's own: a story without one shows none (never its section
name).

**Which stories.** The lead is the story pinned in the Homepage Layout
editor's "Top of the page" panel (saved as the layout's `mainArticle`), when
it's published and has a photo. Every other slot, and the lead when the pin
isn't usable, fills itself from the 40 newest published stories in all
sections: photo slots (leads first) take the newest stories with a photo,
then text slots take the newest left (`planHomeTop`, tests in
`tests/lib/homeTop.test.ts`). The section blocks below skip every story the
top's slots show.

**The Homepage Layout editor** (`components/Dashboard/LayoutEditor`, the
`layout` collection's edit view) has four parts since 2026-12-02: the top's
lead (drop a story with a photo; it can be replaced but not emptied, since
`main_article_id` is NOT NULL in the database), the newsletter box's photo,
the News block's pins, and notes linking the Sports, Features and Opinion
editors. The old skeleton columns (`skeleton`, `grid`, `top1` to
`special`) are still in the database, hidden in the admin; a save clears
them. Dropping them needs a migration (both paths, see
[`migrations.md`](migrations.md)).

**Most Read** (`lib/mostRead.ts`, tests in `tests/lib/mostRead.test.ts`):
five stories, ranked by opens (distinct sessions with an `article_viewed`
event, staff excluded) over the last 60 days, counting only stories
published in the last 60 days. It shows the real top five even when the
top of the homepage shows some of them too: skipping those left a list of
what was left over rather than the standouts. The publish limit matters:
most reading is of archive stories found through search, which would
otherwise fill the list. It is 60 days rather than 30 so the list keeps real
standouts through a month without new stories (winter break); in the
November 2026 data both gave the same top five, all 12 to 26 days old. From May 1 through
August 31 (New York time) the list freezes as it stood at the end of April,
because traffic and publishing drop over the summer. The ranking comes from
PostHog's query API with a read-only personal API key
(`POSTHOG_PERSONAL_API_KEY`, `POSTHOG_PROJECT_ID`, optional
`POSTHOG_API_HOST`, default `https://us.posthog.com`), cached in memory for
the hour (5-second timeout, retried 5 minutes after a failure). Without the
key, or if the query fails, or if fewer than five qualify, the newest
stories not already in the top or the list fill it (a stand-in, so it
doesn't repeat the top). Decided 2026-11-29 from a month
of readership data: a 24-hour list was too thin (the top story had 10
readers), and counting only finished reads (85% scrolled) gave nearly the
same order from a seventh of the data.

The band that sat under the top (Get Involved and the newest photo story,
`ReaderBand.tsx`) was removed on 2026-12-01; git history has it.

**The newsletter box** (`NewsletterSignup.tsx` + `NewsletterForm.tsx`) is
second in Layout I's left column, and after the first voice piece on phones
(edge to edge, with 20px of padding above and below instead of 32px: `slim`). It's a window onto a photo pinned to the
screen, as on Get involved (`components/PhotoWindow`). Editors pick the
photo in the Homepage Layout editor's "Newsletter box" panel (drop a story
to use its featured photo) and place it per screen with the same phone,
tablet and computer previews as the Features and Opinion pitch photos
(`PitchPositionsEditor`, finding the box by `data-newsletter-box`). It's
saved in the layout's `sectionLayouts.newsletter` JSON
(`lib/homeNewsletter.ts`; no migration). With no photo picked, or the
picked one deleted, the box shows the Get involved page's photo at that
page's positions. On a dark tint: "Coming soon",
"The Poly newsletter", then one ruled line: the email ("Your email") on a
hairline with "Notify me →" in small capitals at its end, no boxes. The
heading sits evenly between them: about 18px between the letters above and
below it, and the same to "You're on the list." after a sign-up.
While the reader types, a wave runs back and forth through "The Poly",
turning letters red; leaving the field or scrolling turns them back white
(`PolyWave.tsx`). The address is checked before it's sent
(`lib/newsletterEmail.ts`, the same check the API makes), with the problem
said in plain words under the line. A sign-up sets off a rainbow wave
through the whole heading, which then stays a slowly flowing rainbow until
the page is left or reloaded (globals.css, poly-rainbow). The newsletter
hasn't launched, so this is a waitlist (2026-12-01): the form posts to
`POST /api/newsletter`, which checks the address, lowercases it, skips
duplicates and a hidden honeypot field without saying so, rate-limits each
IP to 5 tries per 10 minutes, and stores it in the `newsletter-signups`
collection. Admins and the EIC see the list in the admin to export it once
an email service is chosen.

**The print edition** (`PrintEdition.tsx`) is in Layout I's top only on
computers (phones always get it),
under the two photo stories below the lead (moved above them on
2026-11-30, back under them on 2026-12-01). It shows two facing pages on tablets and
computers (the front page opens on the right with a plain card on the left:
"Current edition", then the volume and edition large, then the date; its
type scales with the card; the last page closes with a "Past issues" card
linking the Folsom Library's scanned print archive (`lib/printArchive.ts`,
shared with `/archive` and the Student Senate list; point it at an on-site
`/print` page once past issues live in the CMS) and back to the front page,
which riffles every sheet back in one continuous run, about 1.5s, easing in
and out (`usePageTurn`'s `rewind`; it jumps instead with reduced motion,
without WebGL, or if the pages don't load within 1.5s),
on the right) and one page on phones. Under the pages: the page count, then
"Full screen" (the reader) and "PDF" (a download). No grey, no buttons on
the cards (2026-11-30: the issue is not weekly, so no "this week").

**Page turns.** Pages turn like paper: click the left or right page (on
facing pages, clicks within 20px of the spine do nothing), drag one by hand
(it follows the pointer and finishes on release past halfway, or on a
flick), or use the arrows or keys. The arrows are bare chevrons that never
sit on the paper: the spread is inset 48px a side so they sit beside it, on
phones they bracket the page count under the page, and in the full-screen
reader they sit in the dark margin. On phones the page turns away to the left with plain paper
behind it. The viewer stays plain images; during a turn a WebGL canvas
(`top/pageCurl.ts`, three.js, loaded only when the viewer nears the screen)
draws the turning sheet over the pages beneath it, and `top/usePageTurn.ts`
hides the canvas only once those images have decoded. The sheet's shape is
in `lib/pageCurlMath.ts` (the free edge lifts first and lands first). The
sheet must match the image it covers, or the page jumps and blurs when picked
up: `PageCurl.fit` works in device pixels, rounds each page edge the way
Chrome draws images (to a whole CSS pixel in the document, then to a device
pixel), and runs again at the start of every turn; each page is scaled by the
browser to exactly that size before it becomes a texture, so a flat sheet is
one texel per pixel. There is no sound. Without WebGL, with reduced motion, or before a page's image
has loaded, pages change at once. The full-screen reader doesn't turn pages
yet; arrows and swipe change them there.

**Placeholders, to replace before launch:**

- **Print issue**: `lib/printIssue.ts` reads a hand-rendered issue from
  `public/print-prototype/` (kept out of git). Editors will upload each
  week's PDF in the CMS, with the pages rendered to images on upload.
- **Newsletter**: the box collects a waitlist (`newsletter-signups`); the
  newsletter itself waits on an email service, then the list is exported.
- **Layouts**: Layout II is a first draft (2026-12-02), on the dev
  server's switcher only; `/` shows Layout I.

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
place. Opinion's Choice picks show even if the top shows them too (the
editors chose them; Most Read repeats the top the same way). The rules are in
[`lib/homeOpinion.ts`](../lib/homeOpinion.ts) (tests in
`tests/lib/homeOpinion.test.ts`), loaded by
[`lib/homeOpinionData.ts`](../lib/homeOpinionData.ts).

No homepage pins: the Homepage Layout editor's Opinion panel links to the
Opinion Layout editor. Old Opinion pins saved there (`sectionLayouts.opinion`)
are no longer read.
