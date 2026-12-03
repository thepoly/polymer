# Newsroom design: Quiet instrument

The admin at `/newsroom` is being rebuilt screen by screen in one look,
"Quiet instrument", chosen on 2026-12-02 from four prototypes. Payload still
does the work underneath (logins, roles, drafts, versions, the editor,
uploads); only the interface changes.

**See it drawn:** `http://localhost:3004/newsroom-lab/system` on the dev
server (dev only). That page reads `tokens.css` directly and uses the real
`newsroom.css` classes, so it always matches the code.

## Principles

- **Calm and dense.** Many rows on screen, little decoration. Lines and
  quiet grays separate things; color is reserved for meaning.
- **Square and flat.** No rounded corners and no drop shadows, anywhere,
  including Payload's own inputs, buttons and popups (Anthony, 2026-12-02:
  they read as "vibe coded"). Only true circles stay round: avatars, the
  status icons, radio buttons.
- **Red is rare.** Poly red marks the brand (the P), publishing, published
  status and alerts. Nothing else.
- **One mode.** Light only (`admin.theme: 'light'`). There is no dark mode
  and no per-user black theme; the old `blackTheme` user field is hidden.
- **Same features until decided otherwise.** A rebuilt screen does what the
  old one did. New ideas go to the idea bank first.

## Files

| File | What it holds |
| --- | --- |
| `components/Newsroom/tokens.css` | Every color and size (`--nr-*`). Components read only these. |
| `components/Newsroom/payload-theme.css` | Points Payload's variables (`--color-base-*`, `--font-body`, `--nav-width`) at the tokens, sets its radii to 0, and strips its built-in input/button shadows, so stock screens match. |
| `components/Newsroom/newsroom.css` | The components below, plus the release-notes splash. |
| `components/Newsroom/Icon.tsx` | Stroke icons on a 24-unit grid, the Poly P, and `ENTITY_ICON` (one icon per collection). |
| `components/Newsroom/Nav/` | The sidebar (`admin.components.Nav`). |
| `components/Newsroom/Search/`, `lib/newsroomSearch.ts` | The search palette (⌘K / Ctrl+K); `app/api/newsroom/search` is its server half. |
| `components/Newsroom/Today/` | The landing page (`admin.components.views.dashboard`): the copy feed (see below). |
| `components/Newsroom/People/`, `lib/peopleRoster.ts`, `lib/people.ts` | The People page: the Users collection's list view (see below). |
| `components/Newsroom/Articles/`, `lib/articleDesk.ts`, `lib/articleDeskData.ts` | The Articles page: the Articles collection's list view (see below). |
| `lib/copySheet.ts`, `lib/copySheetParse.ts` | Reading and parsing the copy desk's Google Sheet; `app/api/newsroom/copy-feed` serves it to the page. |
| `lib/copyMine.ts` | Which stories on the sheet involve the signed-in person ("Yours"). |
| `components/Newsroom/Login/Brand.tsx` | Payload's `graphics.Logo`: the Newsroom wordmark (`public/newsroom-logo.svg`) at the top of the login card. |
| `components/Newsroom/roles.ts` | Role and section names in words. |
| `components/Newsroom/routes.ts` | `NEWSROOM = '/newsroom'`. Use it for links (see Gotchas). |

All three stylesheets load from `app/(payload)/layout.tsx`, which also loads
Geist and Geist Mono and passes them to the tokens as `--nr-font-sans` and
`--nr-font-mono`.

## Tokens

| Group | Tokens |
| --- | --- |
| Surfaces | `--nr-bg` white, `--nr-side` sidebar/table header, `--nr-hover`, `--nr-active` |
| Lines | `--nr-line`, `--nr-line-strong` (inputs, buttons) |
| Text | `--nr-text`, `--nr-text-2` (secondary), `--nr-text-3` (labels, hints) |
| Accent | `--nr-red`, `--nr-red-soft`, `--nr-red-line` |
| Status | `--nr-blue`, `--nr-amber`, `--nr-green`, `--nr-violet` |
| Sections | `--nr-news` blue, `--nr-features` amber, `--nr-opinion` violet, `--nr-sports` green |
| Type | `--nr-font`, `--nr-mono`; sizes `xs` 11.5, `s` 12.5, `m` 13 (body), `l` 15, `xl` 20, `2xl` 24 |
| Shape | None: square corners, no shadows (no tokens to reach for) |
| Layout | `--nr-nav-width` 232px, `--nr-row` 36px |

## Components (class names)

- **Button**: `nr-button`, `nr-button--primary` (near-black). 30px high.
- **Card**: `nr-card` with `nr-card__head` and `nr-card__body`.
- **Table of rows**: `nr-table` holding `nr-row` links; a header row is
  `nr-row nr-row--header`. Each list sets its own `grid-template-columns`
  (e.g. `nr-row--article`). Rows are 36px; titles truncate.
- **Section head**: `nr-section-head` (title + `nr-count`).
- **Chip**: `nr-chip` (small outlined label).
- **Section dot**: `nr-dot nr-dot--news|features|opinion|sports`.
- **Avatar**: `nr-avatar` (initials), `nr-avatar--l`.
- **Search field**: `nr-search` + `nr-search__input`. The landing page's search box is `nr-searchbox`, a button that opens the palette.
- **Key**: `nr-kbd` ("Ctrl K", "Esc"): square, 1px border, gray fill.
- **Stacked bar and legend**: `nr-stackbar`, `nr-legend`.
- **Empty state**: `nr-empty`.
- **Status icon**: `StatusIcon` (`components/Newsroom/StatusIcon.tsx`). A dashed ring for a
  draft, a filled red check for published.

## The sidebar

`Nav/index.tsx` builds the same groups Payload would (`groupNavItems` over
`visibleEntities`, so permissions and `admin.hidden` still apply) and adds
Home, the Senate / Executive Board links under News Layout, and the account
row (profile link, log out). `Nav/NavClient.tsx` keeps Payload's `nav`
classes and `useNav()` state, because Payload's template uses them for the
width, sticky position and phone slide-in.

On computers (wider than 1024px) the sidebar starts open and remembers each
user's choice: Payload's `nav` preference, saved when they use the menu
button (Anthony, 2026-12-02). Payload itself only remembers above 1440px;
`useRememberedNavOnLaptops` in `Nav/NavClient.tsx` covers 1025 to 1440px
and re-opens the nav before the first paint, so there's no flash. At 1024px
and below it starts closed and opens over the page from the menu button.

## Search (⌘K)

One search for the whole newsroom (`components/Newsroom/Search/`). It opens
with Ctrl+K (⌘K on a Mac) on any page, "/" when the cursor isn't in a field,
the sidebar's Search row (under Home), or the landing page's search box.
Ctrl+K inside the article editor's text is left to the editor. Arrows move,
Enter opens, Ctrl/⌘+Enter or Ctrl-click opens a new tab, Esc or a click
outside closes it.

- **Empty**: the six recently edited articles, then every page in "Go to".
- **Typing**: up to five matching pages ("Go to", matched in the browser:
  every word must appear; "feat lay" finds Features Layout), then the
  server's results: Articles (headline; a pasted article URL or path finds
  that article by slug), People, Photos, Submissions, Short links.
- "Go to" is the sidebar's own list (`Nav/index.tsx`, `searchPlaces`), so
  it shows only what the person can open, plus New article /
  Upload a photo where they may create, and Your account.
- `GET /api/newsroom/search?q=` is signed-in only and runs every query with
  the person's own access rules (`overrideAccess: false`); a collection
  they can't read is left out. Articles are searched with `draft: true`, so
  unpublished headlines are found.
- The palette is mounted by the sidebar and rendered into `<body>`: the
  sidebar is `inert` while closed, which would otherwise disable it. It is
  a fixed box over a dimmed page (the dimming is not a shadow), square, 1px
  border.

## The landing page: copy feed

The landing page is a live view of the copy desk's Google Sheet ("Copy
Spreadsheet"); it replaced the greeting, search, recently edited list and
version rollout on 2026-12-02. The release-notes splash still opens there
once per release. Above the feed, an inspirational saying with the person's
first name, picked at random on each load from `lib/newsroomGreeting.ts`
(24 sayings in 21 languages, English included). Clicking a non-English
saying swaps it for its English meaning, and clicking again swaps back
(`Today/Greeting.tsx`); hovering shows the language and a pronunciation for
non-Latin scripts. The saying sits in a `<bdi lang>` so Arabic reads right
to left without moving the name. The Newsroom wordmark
(`public/newsroom-logo.svg`) sits large and centered at the very top, above the
greeting (48px high, 32px on phones), and opens the public site in a new tab.
It is pulled up into Payload's top bar, which is empty and transparent on
this page, 12px from the top of the window. Add only well-known sayings, checked by a native speaker.

The wordmark has a newspaper's two "ears" in its row (equal side tracks keep
it centered): on the left, today's date and the edition ("Vol. CXLIII,
No. 17", `getCurrentEdition`); on the right, a search box that opens the
search palette. With the sidebar closed the date moves 30px right, clear of
the menu button. When the page is narrower than 760px the date is hidden
and the search box shrinks to its icon.

The Newsroom wordmark is the site masthead (`public/logo-light.svg`) with
"newsroom" in place of "polytechnic". The vertical "the" is the masthead's
own path, copied unchanged. "newsroom" is Raleway (`public/fonts/raleway`)
at weight 555, scale 0.2074, tracking −4.5 units, baseline y 151.6, starting
at x 106.1. The tagline ("serving The Polytechnic since 1885") is Raleway
Italic at weight 441, scale 0.042, tracking −15 units, baseline y 202.5,
ending 98.5 units past the end of "newsroom", the same overhang the
masthead's tagline has past "polytechnic". These settings match the masthead's
outlines when laid over them, so the two marks share size and baseline. To
change the tagline, set it in the same font at the same settings and convert
it to outlines.

The header's menu button and the sidebar's collapse arrow are bare icons,
no box (`payload-theme.css`, `.hamburger`). The sidebar's top shows only
"The Polytechnic"; the red P mark was removed (2026-12-02). The breadcrumbs'
leading P (Payload's `graphics.Icon` home link) is hidden with the "/" after
it, so they read "Articles / Title"; Home is in the sidebar.

**The sheet.** One tab per week, named `M/D`, newest on the left after
`Template`. The feed reads the leftmost visible dated tab. Row 3 names the
columns; each row below is a story:

| Columns | Meaning |
| --- | --- |
| Section, Title, Link, Notes/recordings, Author | The story. Link is a Google Docs chip; the feed links the title to it. |
| Photo | Checkbox |
| Senior editor + Done | Structural edit (often not needed) |
| Reader + Done, Reader + Done | 1st read, 2nd read |
| Section editor | 3rd read: the section editor reads it and suggests more (checkbox) |
| Changes | Every suggestion from the first three reads was read or applied (checkbox) |
| Senior editor | One more senior editor looks it over (a name, no checkbox) |
| EIC/senior board | Final sign-off (checkbox) |
| Published, Pushed | Pushed = held to a later issue |

**Parsing.** By position, after checking the header row matches the
template exactly (`COPY_SHEET_HEADER`). A Comments column after Pushed is
ignored, so the tab reads with or without it. Column names repeat and older tabs
order them differently, so on any mismatch the page shows the expected and
found headers instead of guessing. Rows with no title and no link are
empty slots. Steps are shown as ticked, not as one derived stage: the desk
ticks them out of order. Only http(s) links are rendered.

**On the page.** One table laid out like the sheet (Anthony, 2026-12-02:
each story reads left to right, no grouping): the stories in sheet order,
the sheet's columns in its order under its group labels (1st, 2nd, 3rd,
Final, Status; no Structural label, no 6:30 time).
No Comments column. Section and title form one frozen cell that stays
put when the table scrolls sideways, like the sheet's frozen columns. It is
compact, for less scrolling: 30px rows, the section shown as its
colored square before the title (the word is in the tooltip; a hollow square
means no section), heading and counts on one line, and tracks sized to the
sheet's first names. The columns' minimums add up to 860px, so the table
fits a 1280px window with the sidebar open; narrower windows and phones
scroll sideways. A read with a person shows
a green check and the name when done, an amber ring and the name while it's
being read, and a dash when nobody's on it. Published is the red check;
Pushed is a gray check. Rows that change since the last read flash amber
once.

**Yours.** Stories the signed-in person is on get a 2px bar down their left
edge: amber while a read waits on them, black otherwise. Their own cells (their
name, or a section editor's 3rd read) are filled light green, the name bold in
them. A toggle in the heading ("Yours 3 · 2 reads waiting") shows only those
stories. `lib/copyMine.ts` decides who's on what. A name in a cell is the
person when its first word is their first name and any second word starts
their last name ("Anthony S." yes, "Anthony Ruiz" no). Cells split on commas,
&, /, + and "and". A read waits on them while it's unticked and the story isn't
published or held. Section editors also own the 3rd read of every story in
their section; it waits on them once the 1st and 2nd reads are ticked. Two
people with the same first name both match a bare first name, as on the sheet.
No toggle shows for someone who isn't on the sheet.

**Shortcuts.** Between the greeting and the feed, a fixed strip of links,
the same for everyone: New article, Edit article
(the Articles list), Media, Homepage layout, News layout, Features layout,
Sports layout, Opinion layout (`lib/newsroomShortcuts.ts`,
`Today/getShortcuts.ts`, `Today/Shortcuts.tsx`). A link shows only if
the collection is in the person's sidebar ("New article" also needs create
permission), so a writer sees fewer. One row when the page is at least
1300px wide; narrower, six or more links go to two rows (eight = four and
four), so no label is cut; phones get two columns. With an odd count the
last link spans two cells, so no row has an empty cell. An earlier
version picked each person's most-used places; it's saved in
`polymer-notes/newsroom-shortcuts-usage-20261203/`.

**Live.** The server reads the sheet at most every 30 seconds however many
people have the page open (two Sheets API calls: tab list, then the tab's
cells, about 0.4 s). The page polls `/api/newsroom/copy-feed` (signed-in
staff only) every 30 seconds while the tab is visible. If Google can't be
reached, the last good copy stays up with a notice.

**Access.** A Google Cloud service account (project `polymer-copy-feed`,
`polymer-copy-feed@polymer-copy-feed.iam.gserviceaccount.com`) with Viewer
access to the sheet and the read-only Sheets scope. Env:
`COPY_SHEET_SERVICE_ACCOUNT_JSON` (the key's raw JSON) and `COPY_SHEET_ID`.
Production gets both from GitHub secrets of the same names (`deploy.yml`);
without them the page says the feed isn't connected. To point it at a new
sheet, share the sheet with the service account and change `COPY_SHEET_ID`.

## The landing page: readers

Below the copy feed, readership from PostHog (`Today/ReaderStats.tsx`,
`lib/readerStats.ts`, `GET /api/newsroom/stats`, signed-in only), there to
show editors their work being read. Everyone on staff sees it.

- **This semester**: from Aug 15 (fall) or Jan 1 (spring), New York time, up
  to the current hour. It resets on its own at midnight on each of those
  days (`semesterOf`).
- **Four numbers** for the semester: Readers and Story views (each with its
  average a day), Stories read (old ones included), and the Busiest day.
  No comparison with earlier periods.
- **Readers per day, last 8 weeks**: one column per New York day, days this
  semester dark and earlier ones gray. Only the tallest column is labeled.
  Hover, or focus and the arrow keys, show any day (today says "so far"). A
  hidden table lists every day for screen readers. The chart is drawn at its
  panel's measured size and grows to the height of the lists beside it.
- Beside it, **Most read new stories** (published in the last 30 days) and
  **Most read from the archive** (published before), five each, by readers
  in the last 30 days, which each heading says. They link to the story on
  poly.rpi.edu; headlines wrap to two lines.

Counting matches Most Read: a reader is a distinct PostHog session with an
`article_viewed` event, staff excluded. The counts come from production's
PostHog project, also when running locally.

**Speed.** PostHog takes several seconds per query (7 to 11 s for the three
together over a fall semester), so the page never waits for it: the server
starts the queries, in parallel, while it renders the page, and the browser
asks for the result afterwards. Results are kept for
the hour; a new hour's load serves the last good result meanwhile, and a
failure waits 5 minutes before trying again. While loading, a gray block
holds the space. Without `POSTHOG_PERSONAL_API_KEY` and `POSTHOG_PROJECT_ID`
the section is left out.

## People (the Users list)

`/newsroom/collections/users` is the staff roster (`components/Newsroom/People/`,
set as the Users collection's `admin.components.views.list`). Only admins and
the editor in chief can read other people's accounts, so only they get it;
everyone else is redirected to their own account. Payload's "choose a user"
drawers render the same component and get Payload's own list, unchanged
(`isInDrawer` in `components/Newsroom/listViewProps.ts`: drawers always pass
`disableBulkDelete`; they pass route params too, so those can't tell).

- **Head**: "People" and the staff count; a search box (name, email, role,
  title; every word must match); **Copy emails** (everyone listed under the
  current filters, comma-separated); **Add person** (Payload's create page).
- **Filters**: Staff / Retired (the `retired` flag); Everyone, Admin & EIC,
  Section editors, Writers; **Incomplete profiles** (staff only).
- **Columns**: photo or initials; name with a "You" chip, a red "Locked until"
  chip while failed sign-ins lock the account, and the email; role (a section
  editor's section dot); current titles (positions started and not ended);
  **Profile**, what the public staff page is missing (photo, title, one-liner,
  major, bio; a bio with no text counts as missing; "Empty" when all five
  are), or a green "Complete";
  **Stories**, published articles with them in the byline; **Last story**,
  the latest one's publish date; **Photos**, media credited to them; **Last edit**, their latest
  save of an article, live blog or homepage layout (from the version tables).
- Sorted in masthead order by default (admin, EIC, section editors by
  section, writers, then last name). Name, Role, Stories, Last story, Photos and
  Last edit sort on click; counts and dates start biggest or newest first.
- Narrower than 1100px, Title and Photos drop; narrower than 760px, only
  photo, name and role stay.
- One `payload.find` for the users (headshots and job titles populated; the
  media select must include `filename`, or Payload can't build `url`) and one
  SQL query for the counts, run in parallel. Dates are formatted on the server
  in New York time.

## Photos (the Media list)

`/newsroom/collections/media` is the photo library (`components/Newsroom/Photos/`,
the Media collection's list view; data in `lib/photoLibrary.ts`, URL state in
`lib/photos.ts`). Everyone signed in gets it; "choose a photo" drawers get
Payload's own list (`isInDrawer`).

- **Head**: "Photos" and the upload count; search (caption, alt text, file,
  shoot, photographer; every word must match); **Upload** opens Payload's
  multi-file upload drawer. The photographer defaults to whoever uploads.
- **Filters** (all in the URL, so a view can be linked): Uploads / Old site
  (legacy-archive photos, `sourceUrl` set: no credits, captions or usage);
  Everyone / Mine / one photographer; All / **No credit** / **No caption** /
  **Not used**, with library-wide counts.
- **Grid** (contact sheet): square cells showing the whole frame on gray,
  grouped under runs of one shoot (the photographer named when it's one
  person). Under each: the caption (amber "No caption"), the credit (red "No
  credit"), and where it's used ("In a story", "Used in 3", "Not used").
- **Table**: thumbnail, caption + file, credit, shoot + day taken, used in
  (first use linked, +N), size, uploaded. Narrower than 1100px shoot and size
  drop; narrower than 760px only the photo, caption and credit stay.
- The grid/table choice is remembered in the `nr-photos-view` cookie.
- **Select** photos (checkbox on hover, or "Select this page") to set the
  credit and/or shoot on all of them at once (one REST `PATCH /api/media`).
- 60 per page, newest first; Newer / Older.
- "Used in": lead photo or anywhere in an article's body (inline, gallery,
  carousel), write-in author photo, live blog hero / updates / summary,
  headshot, Get Involved photo, submission. Drafts are marked. Article bodies
  are scanned only for articles saved since the oldest photo being asked
  about (a photo can't be in a body saved before it was uploaded), so
  untouched legacy articles are never read.

## Articles (the Articles list)

`/newsroom/collections/articles` (`components/Newsroom/Articles/`, the
Articles collection's list view; data in `lib/articleDeskData.ts`, URL state
in `lib/articleDesk.ts`). Everyone signed in gets it; "choose an article"
drawers get Payload's own list (`isInDrawer`).

- **Head**: "Articles" and the published count; search (headline, kicker,
  slug, byline; every word must match; a pasted article URL or path finds
  that article by slug); **New article** where the person may create.
- **Counts**, the landing page's ruled tiles: Published (and how many in the
  last 7 days), Drafts (and when the oldest was last saved), Unpublished
  changes (published stories with a newer draft saved), and Published since
  the semester began (Aug 15 / Jan 1, `semesterOf`) with a count per section.
- **Filters** (all in the URL): All / Drafts / Unpublished changes /
  Published; Every section or one; **Mine** (in the byline, or saved last by
  them).
- **Columns**: status icon; headline with a red "Breaking" chip and an amber
  "Unpublished changes" chip; section; byline (staff, then write-ins);
  published day; last saved (the time today, else the day) and by whom.
  Sorted by last saved, or by published date from its column head (`by=`
  in the URL, since Payload reads `sort` itself).
- Each story is shown as its latest save, as Payload's own list did: a
  published story with a newer draft shows the draft's headline, section and
  byline. "Draft" means never published (or unpublished).
- 50 per page; Previous / Next.
- Narrower than 1100px the byline drops; narrower than 760px only the
  status, headline and last saved day stay, and the section buttons show only
  their colored squares.
- Two SQL queries in parallel (the page, the counts), each over every
  article's latest version once.
- Not carried over from Payload's list: column picker, the where-builder, and
  bulk select (publish, unpublish, edit many, delete).

## Live articles (hidden)

The Live Articles collection is hidden from the newsroom
(`admin.hidden` in `collections/LiveArticles.ts`): it was only ever used for
one test. It isn't in the sidebar, the search palette or the create
shortcuts. The collection, its tables, `/live/<slug>` and the homepage live
strip stay as they were, so removing that one line brings it back. The
Photos page still counts a photo used in a live article as used.

## Signed-out pages

Login, forgot password and reset password are Payload's own views (its
`template-minimal`), restyled in `newsroom.css`: a square white card over a
campus photo (`public/images/newsroom-login-2400.webp`, and a 1200px copy
for screens up to 900px wide). Login keeps the newsroom's habit of no submit button: you press Enter,
and `components/Dashboard/Login/LoginHint.tsx` shows "Press Enter to sign in"
inside the password box once both fields are filled. Signing in, password
resets and the redirect back to the page you came from are Payload's,
unchanged.

## Gotchas

- **Admin route.** Payload's config keeps the default `routes.admin`
  (`/admin`), while the app serves the admin at `/newsroom` and redirects
  `/admin` there. Links built from `payload.config.routes.admin` go through
  the redirect and never match the current URL. Use `NEWSROOM`.
- **New components need the import map.** After adding a component path to
  the Payload config, run `pnpm exec payload generate:importmap`.
- **Payload's stock CSS.** Payload's variables live on `:root` and
  `html[data-theme=light]`; override them in `payload-theme.css`, not in
  component CSS.
