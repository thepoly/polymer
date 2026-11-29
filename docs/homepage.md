# The homepage

The homepage is being rebuilt for the December launch. Its new shape, top to
bottom:

1. **The top**: recent and highlighted stories from every section. Not
   rebuilt yet; for now it is still the old skeleton the Homepage Layout
   editor picks (Aries, Gemini or the custom grid).
2. **News**, **Sports**, **Features**, **Opinion**: one block each, in that
   order. Each is built in turn; until a section's block is ready it shows
   the old `SectionBlock`.

Nothing appears twice: each section's block skips every story the top
shows. The route is [`app/(frontend)/page.tsx`](../app/(frontend)/page.tsx)
(`renderSections`). The sections are 36px apart on computers, 32px on
tablets and 40px on phones (the same space above News, under the top). Each block opens with the shared heading
[`HomeSectionHeading`](../components/FrontPage/HomeSectionHeading.tsx): the
section's name in the serif (medium weight: 56px on computers, 48px on tablets,
40px on phones) on a 3px red bar, with a chevron at the far end; the whole heading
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
