# Data Model

Reference for every Payload collection and global. For a step-by-step on
**adding** or **changing** schema, read [`migrations.md`](migrations.md)
first — that part is non-obvious and easy to get wrong.

## Collections

All collections are registered in [`payload.config.ts`](../payload.config.ts).
Slugs below match the URL path under `/admin/collections/<slug>`.

### `articles` — [`collections/Articles.ts`](../collections/Articles.ts)

The main news/sports/features/opinion content type.

- **Drafts**: `versions.drafts: true`, so rows can have `_status='draft'`.
- **`useAsTitle`**: `plainTitle` (a derived plaintext copy of the rich-text
  title, see migration `20260405_000000_migrate_title_to_richtext` and
  the `getPlainText` util).
- **Hooks**:
  - `beforeChange`: stamps `publishedDate` on first publish; stamps
    `lastModifiedBy` on every change; auto-derives `opinionType` from the
    kicker for opinion articles.
  - `afterChange`: emits the `article_published` PostHog event on first
    publish and triggers a breaking-news push if `breakingNews=true`.
- **Access** (see `access` block in the file):
  - `update`: `admin`, `eic` always; `editor` only for articles in their assigned section
  - `create`: `admin`, `eic`, `editor`
  - `delete`: `admin`
  - `read`: published only for anonymous; full access for any logged-in user

### `live-articles` — [`collections/LiveArticles.ts`](../collections/LiveArticles.ts)

Live-blog posts surfaced at `/live` and via the homepage `LiveStrip`.
Updates are append-only; the same `photo_gallery` and `carousel` Lexical
blocks as articles are available in the rich-text update body.

### `layout` — [`collections/Layout.ts`](../collections/Layout.ts)

The single curated homepage configuration. Drafts/versions are enabled so
editorial can stage a new front page without it going live. Includes
lead, top-4, pinned slots, layout template, sections, and volume/issue
metadata.

### Per-section page layouts

- `opinion-page-layout` — [`collections/OpinionPageLayout.ts`](../collections/OpinionPageLayout.ts) (one `layout` json read by `normalizeOpinionLayout` in [`lib/opinionLayout.ts`](../lib/opinionLayout.ts): column pins and image flags, Opinion’s Choice, spotlight authors, plus `pitch`, the photo behind the guest-writer box, and `pitchPositions`, where it sits on phones, tablets and computers. Keys in the json, so no migration; see [`opinion-section.md`](opinion-section.md))
- `features-page-layout` — [`collections/FeaturesPageLayout.ts`](../collections/FeaturesPageLayout.ts) (one `layout` json, the v3 layout read by `normalizeFeaturesLayout` in [`lib/featuresFront.ts`](../lib/featuresFront.ts): pinned cover, section leads and photo reel story, plus `pitch`, the photo behind "Have a suggestion?", and `pitchPositions`, where it sits on phones, tablets and computers. Older shapes keep only their first Featured slot. Keys in the json, so no migration; see [`features-section.md`](features-section.md))
- `sports-page-layout` — [`collections/SportsPageLayout.ts`](../collections/SportsPageLayout.ts)
- `news-page-layout` — [`collections/NewsPageLayout.ts`](../collections/NewsPageLayout.ts) (one `layout` jsonb: lead, Student Government boxes, and the timeline pages' photos, hidden entries, layouts and archive additions; see [`news-section.md`](news-section.md))
- `staff-page-layout` — [`collections/StaffPageLayout.ts`](../collections/StaffPageLayout.ts)

Each is the editor-curated composition for its section landing page.

### `users` — [`collections/Users.ts`](../collections/Users.ts)

Staff accounts. Auth-enabled (`maxLoginAttempts: 5`, `lockTime: 10m`).
Notable fields:

- `roles` (array of `admin | eic | editor | writer | photographer | …`)
- `section` — restricts an editor's `articles` write access to one section
- `slug` — drives `/staff/[slug]` URLs (migration `20260310_211734_add_user_slug`)
- `retired` — when set, the password is rotated to a random value to
  invalidate the account without deleting historical attribution
- `oneLiner`, `seenNewsroomNotice` — minor UX fields

Access: `admin` and `eic` can read/create/update/delete; everyone else
can only see/edit themselves.

### `media` — [`collections/Media.ts`](../collections/Media.ts)

Uploaded assets. Fields:

- `caption`: the photo's caption, which is also its alt text. Shown under the
  photo wherever a story doesn't write its own.
- `description` ("Describe differently"): optional alt text for a photo whose
  caption doesn't say what it shows (charts, illustrations).
- `photographer` (relationship to `users`, defaults to the uploader) or
  `writeInPhotographer` (plain text when the photographer isn't staff).
- `shoot` (the event) and `takenOn` (day taken).
- `driveFileId`: the Google Drive file a photo was imported from; unique.
- `title`, `alt`: older alt text, hidden in the admin. Still read as a
  fallback for photos without a caption, except where they hold a filename
  (the legacy import wrote filenames there).
- `sourceUrl`: legacy-archive photos served from the old site.

Every caption and alt on the site goes through `lib/photoText.ts`: the caption
is a story's own for that use, else the photo's; where it is printed next to
the photo the image's alt is empty (read once, not twice), elsewhere the
caption is the alt; "Describe differently" wins over both.

The `media` upload field inside Lexical also has a per-instance `caption`
and `credit` override (see `payload.config.ts`) so you can re-caption an
image without changing the underlying media row.

### `job-titles` — [`collections/JobTitles.ts`](../collections/JobTitles.ts)

Reusable position labels for staff profile timelines.

### `submissions` — [`collections/Submissions.ts`](../collections/Submissions.ts)

Public op-ed and letter-to-the-editor submissions. Anyone can `create`
(via the public form at `/submit`); `admin`/`eic`/`editor` can read and
update; only `admin` can delete.

### `event-submissions` — [`collections/EventSubmissions.ts`](../collections/EventSubmissions.ts)

Archived event submissions from the removed Features event form. Read-only: `create` is closed, and `/features/submit-event` redirects to `/features`. Kept so past submissions stay readable; dropping it needs a migration.

### `logos` — [`collections/Logos.ts`](../collections/Logos.ts)

Branded section/homepage assets. Served via `/api/logos/file`.

### `schools` — [`collections/Schools.ts`](../collections/Schools.ts)

Opponents RPI teams play, each with its logo (upload collection, files in `MEDIA_DIR`, served via `/api/schools/file`). Seeded from RPI Athletics schedules (all sports, four seasons) by `pnpm db:seed:schools`, which reads `scripts/data/schools.json`; existing schools are left as editors set them, except that a missing logo or athletics link is filled in. Run it once on a new database (including production after the first deploy). RPI's own record (`Rensselaer Polytechnic Institute`) supplies the home side of the `/sports` scoreboard.

Sports articles carry an optional `sport` (values in [`lib/sports.ts`](../lib/sports.ts), matching RPI Athletics slugs; an empty kicker is filled with the sport name) and up to two game results in a `games` array (tables `articles_games` and `_articles_v_version_games`), in playing order. Each game has `opponent` (→ `schools`, required), `date`, `homeAway` (`home` | `away` | `neutral`), `rpiScore`, `opponentScore` and `status` (e.g. "Final/OT"; blank means "Final" when both scores are set, otherwise "Scheduled"). The older single-game columns (`opponent`, `homeAway`, `rpiScore`, `opponentScore`, `gameStatus`) are hidden in the admin and kept so older articles and revisions still read; migration `20261121_000000_add_article_games` copied them into `games`. See [`sports-section.md`](sports-section.md).

### `student-gov-updates` — [`collections/StudentGovUpdates.ts`](../collections/StudentGovUpdates.ts)

Short Student Senate / Executive Board items (title, blurb, date, `body`: `senate` | `eboard`) shown on the timelines and the /news boxes. Hidden from the sidebar; edited from the timeline page editors. Create/update: admin, EIC, news-section editors; delete: admin, EIC.

### `student-gov-terms` — [`collections/StudentGovTerms.ts`](../collections/StudentGovTerms.ts)

One Senate or E-Board term, GM Week to GM Week: `body`, Senate `number`, `startsOn` (first meeting; decides which term every entry falls in), `gmWeekOn`, `gmWeekStory` (→ `articles`), `hasCoverage`, and a `leaders` array (table `student_gov_terms_leaders`: name, ordinal, how, startedOn). `name` and the unique `slug` (`senate-57`, `eboard-2026-27`) are set by a `beforeValidate` hook. Seeded by `pnpm db:seed:terms`. Same access as the updates. See [`news-section.md`](news-section.md).

### `redirects` — [`collections/Redirects.ts`](../collections/Redirects.ts)

Short tracked links at `poly.rpi.edu/<path>`. `path` is one lowercase segment (validated against the site's own top-level routes in [`lib/redirects.ts`](../lib/redirects.ts)); `destination` is a full URL or a site-relative path. `middleware.ts` holds the table in memory (30s refresh), answers a match with a `302` + `Cache-Control: no-store`, and captures a `redirect_followed` PostHog event (`redirect_path`, `redirect_destination`, referrer, user agent, any `utm_*` params). Staff (`admin`, `eic`, `editor`) manage them in the admin.

### `newsletter-signups` — [`collections/NewsletterSignups.ts`](../collections/NewsletterSignups.ts)

The newsletter waitlist: emails readers leave in the homepage's newsletter box before the newsletter launches. `email` (email, unique, indexed, stored lowercase) and `source` (where they signed up, `homepage`), plus timestamps. Written only by `POST /api/newsletter` ([`app/api/newsletter/route.ts`](../app/api/newsletter/route.ts)), which validates the address, skips duplicates and a honeypot field, and rate-limits by IP; the collection's own `create` and `update` are closed. `admin` and `eic` read (to export the list once an email service is chosen); `admin` deletes. Migration `20261201_000000_add_newsletter_signups` (deploy batch 40).

### `device-tokens` — [`collections/DeviceTokens.ts`](../collections/DeviceTokens.ts)

Registered Android FCM tokens. Schema:

- `token` (text, unique, indexed)
- `platform` (`android | ios`, default `android`)
- `lastSeenAt`
- timestamps

Access:

- `create`: anonymous (the Android client posts to `/api/push/register`)
- `read` / `delete`: `admin` only
- `update`: nobody (the registration endpoint deletes-and-re-creates if
  needed)

## Globals

Registered in `payload.config.ts` under `globals: [Theme, Seo]`.

### `theme` — [`collections/Theme.ts`](../collections/Theme.ts)

Site-wide visual configuration. A grid of color fields, typography
choices, and a header animation toggle. On change, `theme` calls
`revalidatePath('/')` so the site picks up new colors without a deploy.

### `seo` — [`collections/Seo.ts`](../collections/Seo.ts)

Default SEO metadata: site title, description, Open Graph image, Twitter
defaults, and per-section overrides (e.g. `news_more` SEO block from
migration `20260424_000000_add_news_more_seo_fields`). Versioning is
enabled, so the `_seo_v` shadow table mirrors most fields.

## Generated types

Payload writes a single TypeScript types file at
[`payload-types.ts`](../payload-types.ts). After any schema change run:

```bash
pnpm generate:types
```

CI doesn't regenerate; the file is committed.

## Custom Lexical blocks

Defined inline in `payload.config.ts` and reused by both `articles` and
`live-articles`:

- `photo_gallery` — array of `{ image, caption }` (image is a `media` upload),
  plus an optional block-level `caption` shown under the gallery that replaces
  the per-photo captions
- `carousel` — array of `{ image, caption }`; rendered as a swipe carousel on
  the frontend

The `media` upload feature also injects two extra fields on the embedded
upload reference: `caption` (per-use caption) and `credit` (per-use
photographer override).
