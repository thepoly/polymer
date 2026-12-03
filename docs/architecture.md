# Architecture

A working mental model of how Polymer fits together. Read this first.

## High-level shape

Polymer is a single Next.js 16 app that hosts:

- the **public site** (App Router routes under `app/(frontend)/`)
- the **Payload CMS admin** (mounted under `/admin`, served from `app/(payload)/`)
- a small set of **JSON APIs** (`app/api/*`) — search, health, push,
  weather, public submission forms, and internal admin hooks

It talks to two PostgreSQL databases:

- the **primary** Payload-managed DB (`DATABASE_URL`) — current articles,
  layout, users, media, etc.
- an optional **legacy archive** (`LEGACY_DATABASE_URI`) — the old Wagtail
  Poly site, queried read-only by the search and `/archive` endpoints

A self-hosted PostHog instance (`t.poly.rpi.edu`) receives privacy-filtered
analytics; FCM HTTP v1 is the transport for breaking-news pushes to the
Android and iOS apps.

```
                ┌─────────────────────────────────────────────────┐
                │                   Next.js 16                    │
                │                                                 │
   browser ───▶ │  app/(frontend)/  ──▶ Payload (in-process)      │
                │  app/(payload)/   ──▶ Postgres (primary)        │
                │  app/api/*        ──▶ Postgres (legacy archive) │
                │                                                 │
                └───────────────┬───────────────┬─────────────────┘
                                │               │
                          PostHog (t.poly)   FCM HTTP v1
```

## Runtime layers

### Frontend — `app/(frontend)/`

Plain App Router server components. Article-rendering branches by section
and content flag:

- standard / news / sports / features → `components/Article/StandardLayout`
- opinion → `components/Article/OpinionLayout`
- first paragraph contains `#photofeature#` → `components/Article/PhotofeatureLayout`

Text article headers leave 29.25px below the fixed article strip on phones
and 35.25px from the `md` breakpoint (Opinion: 21px / 27px), a 25% reduction
from 39px / 47px (Opinion: 28px / 36px). Layouts reserve 60px for the 56px
strip, its 1px border and clearance. Standard article margins are 6.25px /
12.25px with 20px header padding; Opinion uses 9px / 15px with 9px padding.
Mobile photofeatures use the same spacing; their desktop hero stays full-screen.

All four sections use `components/Article/ArticleSectionLabel.tsx` above the
article title: centered accent section name, uppercase kicker in the main
text color, and a short rule. The section name links to its section page; a
2px accent underline draws left to right on hover and keyboard focus (shown
instantly with reduced motion), matching the section link in the sticky
article strip. Empty kickers and kickers matching the section are omitted. Opinion uses its stored kicker, falling back to its type label
for older articles. Photofeature heroes use white kicker text and a white rule
over the photo; mobile photofeatures use the standard header.

Article titles use regular weight, including bold spans stored in rich-text
headlines. These overrides apply only to the title within standard, Opinion,
photofeature and live articles, and to the title in the sticky article strip;
italic emphasis is preserved.

News recommendation titles at the bottom of articles also use regular weight,
including bold spans in their rich-text headlines. The News block leaves
32px above its heading and 34px below its content on phones, and 46px above
and below from `md`, halving its previous surrounding gaps. Bottom spacing
includes the footer's existing 12px margin. The Sports block is tighter
still: 24px from the author rule to Continue Reading and from the last
recommendation to the footer rule at every width.

Article pages below 1024px keep a menu button fixed at the top left throughout
the article. Phones keep the logo centered while scrolling. Tablets start
with the centered logo and switch to `Section | Title` after 100px of
scrolling. Both tablet text links return to the section page. The same fixed
button serves the photofeature hero and the article beneath it. The button opens the same
`MobileMenuDrawer` as the mobile header and photofeature hero. It is a portalled
modal dialog with a visible close button, archive search (first, since
2026-12-02), section descriptions/current-section marker in rows with 12px
vertical padding and a 72px minimum height (10px and 64px on phones),
paper links, `/get-involved` link, dark-mode switch and colophon. On phones
the dark-mode switch is a small one in the drawer's top bar, beside "The
Polytechnic"; tablets keep the full-width row above the colophon. The paper group leads with a large Get involved link, accent
arrow and "Join the staff, submit an op-ed, or send a tip." description. A rule
separates it from one row of uppercase About, Archives, Staff and Contact links,
with decorative dot separators and 44px-tall targets. The row's type scales
to fit narrow phones. Phone width is min(86vw, 360px); tablets use 380px. Changing the
theme keeps the drawer open, preserving its focus, scroll position and page
isolation. During a circular theme reveal with the drawer open, the page's
view-transition layer supplies a steady 4px blur directly, avoiding browser
bugs that omit backdrop filters from snapshots. The backdrop's own blur is
disabled only during that capture/animation so it is not applied twice;
its dimming remains. Live blur resumes immediately afterward to avoid an
unblurred frame during the handoff; the backdrop's dimming still fades.
The panel captures separately to stay sharp and follows
the same circular reveal. Only the open panel claims a transition name.
Without view transitions, the
existing color fade retains the live backdrop blur.
Its search uses the same `UnderlinedSearchForm` as section-page
footers: a typing field, accent underline and rainbow wave, submitting a GET
request to `/search`.
Drawer searches are site-wide; section footers retain their section filter.
Submitting closes the drawer without returning focus to the menu trigger.
Its footer comes last, with split safe-area padding.
Its lower area holds the latest published stories across all sections, with
section labels, regular-weight headlines and dates in Troy's time zone: up
to five, dropped from the end until the panel no longer scrolls (checked
again when the window changes height and once web fonts load), so tall
screens show more and short ones fewer, down to none (the "Latest" heading
then goes too). The colophon line goes before the last story does. Only a
screen too short for the menu itself (an iPhone SE, a phone held sideways)
still scrolls. The optional feed loads when a phone or tablet drawer opens, using
the public collection API without credentials and selecting only summary
fields. Requests are shared/cached for one minute; future/invalid items are
excluded, and an empty or unavailable feed leaves the navigation usable.
Both sizes share the feed cache. Story links close the modal.
Opening moves focus inside; Tab stays in the dialog and the page behind is
inert. Close restores prior inert/scroll state and focus (to the button that
opened it, without scrolling the page to it), except when following
a link or opening search. Besides the header's button, tablets open it from
the slim scrolled bar (`ScrolledMasthead`): once the phone-style header has
scrolled off, that bar slides in as on computers, with the menu button
before the date, a 200px logo and Advertise only from 900px wide so the
logo stays centred. It opens the drawer through `components/siteMenu.ts`
(an event `HeaderClient` listens for). The 220ms swipe/slide uses the rendered panel width;
reduced motion disables transitions. Font tokens are carried across the portal
to preserve article-local Follytechnic styling. The fixed article trigger
closes the drawer on resize. Photofeatures support swipe-to-open through the
drawer for the current breakpoint. Closed drawers ignore touches while
another drawer is open.
Theme/share controls stay on the right. During desktop pinch zoom, the
article strip follows the visible viewport as it pans, and the title
truncates within the available width.

The desktop header's "Submit" and drawer's "Get involved" links open
`/get-involved`, a server-rendered hub
for joining staff, submitting an op-ed/letter through `/submit`, and sending a
news tip. Only the mutually exclusive native desk accordion and clipboard
button need client components. Desk rows animate their measured height over
220ms on opening and closing, continuing from their current height on rapid
clicks. Closing content is inert; reduced motion and width changes settle
immediately. Native grouped details remain available without JavaScript.
The copy button selects the email text if
clipboard access fails. Meetings use the times/room already on `/contact`;
update both pages if these change. Below 1024px, meetings appear first and
native jump links remain visible. Desktop groups the staff introduction,
meeting times and desk list in the left column, with op-ed submissions and
news tips stacked in the right column. From 768px, the content aligns with
the header container. Below 1024px, the title stays on one line at 26–30px on
phones and 40–44px on tablets, with 24px below the date strip and 20px before
its divider. The path index uses 16px text and 44px tap targets with compact
padding; the staff section has no trailing divider.
Desktop retains its 76px title with balanced wrapping, without a hero divider,
and uses a 24px gap before the column labels.
Tablet and desktop leave 24px between the final content and the footer rule.
The news-tip section has no top divider and starts 24px after the submission
button, preserving the short hairline beside its label. Its email sits on the
page's own background (no photo behind it since 2026-11-28), lined up with the
heading; only its Copy button is a window onto the page photo.
An events/advertising block follows news tips, stacking below 640px. It shows
`features@poly.rpi.edu` for event details and `business@poly.rpi.edu` for ads;
both reuse the copy control with distinct accessible labels. At all widths,
the block's rule sits 24px below the news email box.
Jump-link smooth scrolling is disabled for reduced motion.
Metadata is static and the route is included in the sitemap; no SEO schema or
submission/contact/staff behavior changes are required.

Homepage composition is **data-driven**: the `layout` collection (one
versioned global-ish doc) describes what's pinned, what's lead, and which
sections render below. `app/(frontend)/page.tsx` reads layout and supplements
empty slots with recent stories from each section.

The header animation, theme colors, and SEO defaults all come from globals
(`theme`, `seo`) so they can be edited from the admin without a deploy.

The desktop section underline slides between section links. Opening a
section from the landing page brings its underline in from outside the
rule's left edge and slides it beneath the selected label at a fixed width.
Choosing the masthead logo from a section carries that underline onto the
landing-page rule and slides it off the left edge, without delaying navigation.
It uses the section slide's 420ms timing and easing, with the active-colour text
following the bar. Reduced motion and mobile skip these entrance and exit
animations; resizing or navigating again cleans them up.

### Payload — `app/(payload)/` and `payload.config.ts`

Payload is mounted in-process (no separate server). The config wires up:

- collections (`collections/*.ts`) — articles, live-articles, layout,
  per-section page layouts, users, media, job titles, submissions,
  event submissions, logos, device tokens
- globals — `theme`, `seo`
- the Lexical rich-text editor with two custom blocks (`photo_gallery`,
  `carousel`) and a `media` upload field that adds a caption + photo-credit
  override
- the newsroom interface (`components/Newsroom/`, see
  [`newsroom-design.md`](newsroom-design.md)): a custom sidebar
  (`admin.components.Nav`) and landing page (`views.dashboard`), plus login
  graphics; the admin is light-only (`admin.theme: 'light'`)
- "Preview draft" / "Copy preview link" in the article edit view's three-dot
  menu (`admin.components.edit.editMenuItems`), which open
  `/preview/:id`: the latest saved version rendered through the public article
  layouts, behind the newsroom login (signed-out visitors are sent to
  `/newsroom/login` and back)

`db.push` is enabled in development unless `PAYLOAD_DISABLE_PUSH=1` —
useful when you want to run migrations against your dev DB without Payload
auto-syncing on the side.

### API routes — `app/api/`

Roughly grouped:

- **public read**: `health`, `search`, `search/spellcheck`,
  `search/archive-date`, `archive/day`, `staff/[slug]`, `weather`,
  `logos/file`
- **public write**: `submit`, `push/register`
- **internal**: `push/send` (requires `x-internal-secret`), `inline-edit`,
  `admin/archive`, `newsroom/admin-move-notice`

Most are thin wrappers around `getPayload({ config })` and the legacy
Postgres pool helpers in `lib/`.

### Middleware — `middleware.ts`

Matches the article URL pattern `/:section/:year/:month/:slug` and, if the
matching `articles` row exists but is **not** published, returns a `410
Gone`. This is so search engines de-index unpublished articles faster than
they would from a bare 404. There's a tiny in-process cache (`CACHE_TTL_MS
= 60_000`) so the lookup doesn't run on every hit. Ignored paths (assets,
`/api`, `/admin`, sitemaps, etc.) are excluded by the matcher config.

The middleware runs in the **Node.js runtime** (`export const runtime =
'nodejs'`) so it can import Payload directly. Edge would have meant an
internal HTTP call back into the app, which CodeQL flagged as SSRF.

## Data lifecycle

1. **Drafts**: editors create articles in the admin. `versions.drafts: true`
   on the `articles` collection means rows can exist with
   `_status='draft'` and never be visible to anonymous readers.
2. **Publish**: in `Articles.beforeChange`, the first transition to
   `_status='published'` writes `publishedDate = NOW()`. `lastModifiedBy`
   is stamped on every change so each version captures who made it.
3. **Side effects** (in `Articles.afterChange`):
   - PostHog `article_published` event
   - if `breakingNews=true`, fire-and-forget POST to `/api/push/send` with
     `INTERNAL_PUSH_SECRET` → fans out FCM to every `device-tokens` row
4. **Live**: `live-articles` is its own collection with append-only
   `updates`. It feeds `/live` and the homepage `LiveStrip`.
5. **Unpublish**: setting status back to draft does not delete the row but
   the middleware will start serving `410` for the URL.

## How the homepage gets built

`app/(frontend)/page.tsx`:

1. Fetches the `layout` doc (versioned; latest published version wins):
   the top's pinned lead (`mainArticle`), the News block's pins and the
   newsletter box's photo (`sectionLayouts`).
2. Fills the top (Layout I, `lib/homeTop.ts` and `lib/homeTopData.ts`)
   from the newest stories around that lead.
3. Builds the sections under the top (News, Sports, Features, Opinion),
   each skipping stories the top shows. See [`homepage.md`](homepage.md).
4. Reads the `theme` global for colors / typography and the `seo` global
   for metadata.
5. Returns server-rendered HTML; client islands handle search overlay,
   mobile menu, header animation, and the live strip.

## Key files to know

| Concern | File |
| --- | --- |
| Payload setup | [`payload.config.ts`](../payload.config.ts) |
| Article schema + hooks | [`collections/Articles.ts`](../collections/Articles.ts) |
| Live blog schema | [`collections/LiveArticles.ts`](../collections/LiveArticles.ts) |
| Homepage layout schema | [`collections/Layout.ts`](../collections/Layout.ts) |
| 410-on-unpublished middleware | [`middleware.ts`](../middleware.ts) |
| Health probe | [`app/api/health/route.ts`](../app/api/health/route.ts) |
| Search | [`app/api/search/route.ts`](../app/api/search/route.ts), [`utils/search.ts`](../utils/search.ts), [`lib/payloadArchive.ts`](../lib/payloadArchive.ts) |
| Breaking-news fan-out | [`app/api/push/send/route.ts`](../app/api/push/send/route.ts), [`lib/fcm.ts`](../lib/fcm.ts) |
| Token registration | [`app/api/push/register/route.ts`](../app/api/push/register/route.ts) |
| PostHog (server) | [`lib/posthog-server.ts`](../lib/posthog-server.ts), [`lib/posthog-config.ts`](../lib/posthog-config.ts) |
| PostHog (client) | [`instrumentation-client.ts`](../instrumentation-client.ts) |
| PM2 runtime | [`ecosystem.config.cjs`](../ecosystem.config.cjs) |
| CI | [`.github/workflows/ci.yml`](../.github/workflows/ci.yml) |
| Deploy | [`.github/workflows/deploy.yml`](../.github/workflows/deploy.yml) |
| Android | [`mobile/android/`](../mobile/android/) |
| iOS | [`mobile/ios/`](../mobile/ios/), [`.github/workflows/ios-build.yml`](../.github/workflows/ios-build.yml) |
