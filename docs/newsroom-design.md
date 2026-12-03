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
| `components/Newsroom/Today/` | The landing page (`admin.components.views.dashboard`). |
| `components/Newsroom/Login/Brand.tsx` | Payload's `graphics.Logo`: the masthead wordmark (`public/logo-light.svg`, as in the site header) and the "Newsroom" rule at the top of the login card. |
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
- **Search field**: `nr-search` + `nr-search__input`.
- **Stacked bar and legend**: `nr-stackbar`, `nr-legend`.
- **Empty state**: `nr-empty`.
- **Status icon**: `StatusIcon` in `Today/index.tsx`. A dashed ring for a
  draft, a filled red check for published.

## The sidebar

`Nav/index.tsx` builds the same groups Payload would (`groupNavItems` over
`visibleEntities`, so permissions and `admin.hidden` still apply) and adds
Home, the Senate / Executive Board links under News Layout, and the account
row (profile link, log out). `Nav/NavClient.tsx` keeps Payload's `nav`
classes and `useNav()` state, because Payload's template uses them for the
width, sticky position and phone slide-in.

Payload closes the sidebar by default at 1440px wide and below and opens it
over the page from the menu button; the old sidebar did the same.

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
