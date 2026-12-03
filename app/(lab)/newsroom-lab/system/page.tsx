import { readFile } from 'node:fs/promises'
import path from 'node:path'
import React from 'react'
import { Icon, ICON_NAMES, PolyP } from '@/components/Newsroom/Icon'
import { StatusIcon } from '@/components/Newsroom/StatusIcon'
import '@/components/Newsroom/tokens.css'
import '@/components/Newsroom/newsroom.css'

/**
 * Newsroom design reference (docs/newsroom-design.md, drawn). Uses the real
 * tokens.css and newsroom.css, and lists tokens straight from tokens.css, so
 * it shows what the admin actually uses. Dev only, like the rest of the lab.
 */

type Token = { name: string; value: string }
type Group = { label: string; tokens: Token[] }

async function readTokens(): Promise<Group[]> {
  const css = await readFile(path.join(process.cwd(), 'components/Newsroom/tokens.css'), 'utf8')
  const body = css.slice(css.indexOf(':root'))
  const groups: Group[] = []
  for (const raw of body.split('\n')) {
    const line = raw.trim()
    const heading = line.match(/^\/\*\s*([^*:]+?)(?::.*)?\s*\*\/$/)
    if (heading) {
      groups.push({ label: heading[1].trim(), tokens: [] })
      continue
    }
    const token = line.match(/^(--nr-[\w-]+):\s*(.+);$/)
    if (token && groups.length) groups[groups.length - 1].tokens.push({ name: token[1], value: token[2] })
  }
  return groups.filter((g) => g.tokens.length)
}

const SECTIONS = [
  ['principles', 'Principles'],
  ['color', 'Color'],
  ['type', 'Type'],
  ['shape', 'Shape and layout'],
  ['components', 'Components'],
  ['sidebar', 'Sidebar'],
  ['icons', 'Icons'],
  ['files', 'Files and gotchas'],
] as const

// Inside the lab the fonts come from the lab layout's next/font variables.
const fontVars = {
  '--nr-font': 'var(--font-geist), system-ui, sans-serif',
  '--nr-mono': 'var(--font-geist-mono), ui-monospace, monospace',
} as React.CSSProperties

function H2({ id, children, note }: { id: string; children: React.ReactNode; note?: string }) {
  return (
    <div id={id} className="mt-14 mb-4 scroll-mt-6 border-b border-(--nr-line) pb-2 first:mt-0">
      <h2 className="text-[17px] font-semibold tracking-[-0.01em]">{children}</h2>
      {note && <p className="mt-0.5 text-[12.5px] text-(--nr-text-2)">{note}</p>}
    </div>
  )
}

function Label({ children }: { children: React.ReactNode }) {
  return <div className="mb-2 text-[11.5px] font-medium text-(--nr-text-3)">{children}</div>
}

function Code({ children }: { children: React.ReactNode }) {
  return <code className="bg-(--nr-hover) px-1 py-px font-(family-name:--nr-mono) text-[11.5px] text-(--nr-text)">{children}</code>
}

export default async function DesignSystemPage() {
  const groups = await readTokens()
  const colorGroups = groups.filter((g) => g.tokens.every((t) => t.value.startsWith('#')))
  const type = groups.find((g) => g.label === 'Type')
  const sizes = type?.tokens.filter((t) => t.name.startsWith('--nr-size-')) ?? []
  const layout = groups.find((g) => g.label === 'Layout')

  return (
    <div className="min-h-screen bg-(--nr-bg) text-(--nr-text)" style={{ ...fontVars, fontFamily: 'var(--nr-font)', fontSize: 13 }}>
      <div className="mx-auto grid max-w-[1180px] grid-cols-[200px_minmax(0,1fr)] gap-12 px-8 py-10">
        {/* Contents */}
        <aside className="sticky top-10 self-start">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center bg-(--nr-red) text-white">
              <PolyP size={13} />
            </span>
            <span className="font-semibold">Newsroom design</span>
          </div>
          <nav className="mt-5 flex flex-col gap-px">
            {SECTIONS.map(([id, label]) => (
              <a key={id} href={`#${id}`} className="nr-nav__link">
                {label}
              </a>
            ))}
          </nav>
          <p className="mt-6 text-[11.5px] leading-relaxed text-(--nr-text-3)">
            Drawn from <Code>tokens.css</Code> and <Code>newsroom.css</Code>. Written rules: <Code>docs/newsroom-design.md</Code>.
          </p>
        </aside>

        <main className="min-w-0">
          <p className="text-[11.5px] font-medium text-(--nr-red)">Quiet instrument · chosen 2026-12-02</p>
          <h1 className="mt-1 text-[24px] font-semibold tracking-[-0.02em]">The newsroom’s look, in one page</h1>
          <p className="mt-1 max-w-[640px] text-(--nr-text-2)">
            Everything the admin at /newsroom is built from. Payload still does the work underneath; this is only the interface.
          </p>

          {/* Principles */}
          <H2 id="principles">Principles</H2>
          <div className="grid grid-cols-2 gap-3">
            {[
              ['Calm, dense, square', 'Many rows on screen, little decoration. Square corners and no shadows: lines and quiet grays separate things; color is reserved for meaning.'],
              ['Red is rare', 'Poly red marks the brand (the P), publishing, published status and alerts. Nothing else.'],
              ['One mode', 'Light only. No dark mode, no per-user black theme.'],
              ['Same features until decided', 'A rebuilt screen does what the old one did. New ideas go to the idea bank first.'],
            ].map(([title, text]) => (
              <div key={title} className="nr-card nr-card__body">
                <div className="font-medium">{title}</div>
                <p className="nr-muted mt-1 leading-relaxed">{text}</p>
              </div>
            ))}
          </div>

          {/* Color */}
          <H2 id="color" note="Every color the components may use. Components never hard-code a value.">
            Color
          </H2>
          {colorGroups.map((g) => (
            <div key={g.label} className="mb-6">
              <Label>{g.label}</Label>
              <div className="grid grid-cols-4 gap-3">
                {g.tokens.map((t) => (
                  <div key={t.name} className="overflow-hidden border border-(--nr-line)">
                    <div className="h-14 border-b border-(--nr-line)" style={{ background: t.value }} />
                    <div className="px-2.5 py-2">
                      <div className="font-(family-name:--nr-mono) text-[11.5px]">{t.name}</div>
                      <div className="font-(family-name:--nr-mono) text-[11px] text-(--nr-text-3) uppercase">{t.value}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
          <Label>In use</Label>
          <div className="flex flex-wrap items-center gap-4 border border-(--nr-line) p-4">
            <span className="text-(--nr-text)">Primary text</span>
            <span className="text-(--nr-text-2)">Secondary text</span>
            <span className="text-(--nr-text-3)">Labels and hints</span>
            <span className="bg-(--nr-red-soft) px-2 py-1 text-[12px] font-medium text-(--nr-red)">Alert on red-soft</span>
            {(['news', 'features', 'opinion', 'sports'] as const).map((s) => (
              <span key={s} className="flex items-center gap-1.5 text-[12.5px] text-(--nr-text-2)">
                <span className={`nr-dot nr-dot--${s}`} /> {s.charAt(0).toUpperCase() + s.slice(1)}
              </span>
            ))}
          </div>

          {/* Type */}
          <H2 id="type" note="Geist for everything, Geist Mono for numbers and codes. 13px is the body size.">
            Type
          </H2>
          <div className="nr-table">
            {sizes.map((t) => (
              <div key={t.name} className="grid grid-cols-[150px_70px_minmax(0,1fr)] items-baseline gap-4 border-b border-(--nr-line) px-4 py-3 last:border-0">
                <span className="font-(family-name:--nr-mono) text-[11.5px] text-(--nr-text-2)">{t.name}</span>
                <span className="font-(family-name:--nr-mono) text-[11px] text-(--nr-text-3)">{t.value}</span>
                <span className="truncate" style={{ fontSize: t.value, fontWeight: parseFloat(t.value) >= 20 ? 600 : 400, letterSpacing: parseFloat(t.value) >= 20 ? '-0.01em' : undefined }}>
                  Senate passes Union budget after three-hour debate
                </span>
              </div>
            ))}
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <div className="nr-card nr-card__body">
              <Label>--nr-font · Geist</Label>
              <div className="text-[22px] font-semibold tracking-[-0.01em]">Aa Bb Cc 0123</div>
              <div className="nr-muted mt-1">Regular 400 · Medium 500 · Semibold 600</div>
            </div>
            <div className="nr-card nr-card__body">
              <Label>--nr-mono · Geist Mono</Label>
              <div className="font-(family-name:--nr-mono) text-[22px]">842/900 · 0123</div>
              <div className="nr-muted mt-1">Word counts, versions, addresses, counts</div>
            </div>
          </div>

          {/* Shape */}
          <H2 id="shape" note="Square corners and no drop shadows, anywhere. Lines separate things; nothing floats.">
            Shape and layout
          </H2>
          <div className="grid grid-cols-4 gap-3">
            <div className="flex flex-col items-center gap-3 border border-(--nr-line) p-4">
              <div className="h-14 w-20 border border-(--nr-line-strong) bg-(--nr-side)" />
              <div className="text-center text-[11.5px] text-(--nr-text-2)">Every box: square, 1px line</div>
            </div>
            <div className="flex flex-col items-center gap-3 border border-(--nr-line) p-4">
              <div className="flex h-14 items-center gap-2">
                <span className="nr-avatar">AS</span>
                <StatusIcon published />
                <StatusIcon published={false} />
              </div>
              <div className="text-center text-[11.5px] text-(--nr-text-2)">Only true circles are round</div>
            </div>
            {layout?.tokens.map((t) => (
              <div key={t.name} className="flex flex-col justify-center gap-1 border border-(--nr-line) p-4">
                <div className="text-[20px] font-semibold tabular-nums">{t.value}</div>
                <div className="font-(family-name:--nr-mono) text-[11.5px]">{t.name}</div>
                <div className="text-[11.5px] text-(--nr-text-3)">{t.name.includes('nav') ? 'Sidebar width' : 'Row height in tables'}</div>
              </div>
            ))}
          </div>

          {/* Components */}
          <H2 id="components" note="Class names from newsroom.css. Each sample below is the real class.">
            Components
          </H2>

          <div className="grid grid-cols-2 gap-6">
            <div>
              <Label>
                Buttons · <Code>nr-button</Code> <Code>nr-button--primary</Code>
              </Label>
              <div className="flex gap-2">
                <button className="nr-button nr-button--primary">
                  <Icon name="plus" size={14} stroke={2} /> New article
                </button>
                <button className="nr-button">
                  <Icon name="search" size={14} /> Secondary
                </button>
              </div>
            </div>
            <div>
              <Label>
                Chips, dots, avatars · <Code>nr-chip</Code> <Code>nr-dot</Code> <Code>nr-avatar</Code>
              </Label>
              <div className="flex items-center gap-3">
                <span className="nr-chip">Student Senate</span>
                <span className="nr-chip">Media</span>
                <span className="nr-dot nr-dot--news" />
                <span className="nr-dot nr-dot--sports" />
                <span className="nr-avatar">AS</span>
                <span className="nr-avatar nr-avatar--l">A</span>
              </div>
            </div>
            <div>
              <Label>
                Status · <Code>StatusIcon</Code>
              </Label>
              <div className="flex items-center gap-5 text-(--nr-text-2)">
                <span className="flex items-center gap-2">
                  <StatusIcon published={false} /> Draft
                </span>
                <span className="flex items-center gap-2">
                  <StatusIcon published /> Published
                </span>
              </div>
            </div>
            <div>
              <Label>
                Section head · <Code>nr-section-head</Code> <Code>nr-count</Code>
              </Label>
              <div className="nr-section-head">
                <h2>Recently edited</h2>
                <span className="nr-count">10</span>
              </div>
            </div>
          </div>

          <div className="mt-6">
            <Label>
              Search field · <Code>nr-search</Code>
            </Label>
            <label className="nr-search" style={{ margin: 0 }}>
              <Icon name="search" size={15} />
              <input className="nr-search__input" placeholder="Search articles, people, photos, layouts" aria-label="Sample search field" />
            </label>
          </div>

          <div className="mt-6">
            <Label>
              Table of rows · <Code>nr-table</Code> <Code>nr-row</Code> <Code>nr-row--header</Code> <Code>nr-row--article</Code>
            </Label>
            <div className="nr-table">
              <div className="nr-row nr-row--article nr-row--header">
                <span />
                <span>Headline</span>
                <span>Section</span>
                <span className="nr-row__authors">Byline</span>
                <span className="nr-row__date">Published</span>
                <span className="nr-row__edited">Last edited</span>
              </div>
              {[
                { t: 'Senate passes Union budget after three-hour debate', s: 'news', a: 'Jamie Liu, Owen Delgado', p: null, e: 'Dec 2, 9:41 PM' },
                { t: 'Engineers defeat Union at Houston Field House', s: 'sports', a: 'Sam Carter', p: 'Nov 22', e: 'Nov 22, 11:52 AM' },
                { t: 'Inside the lab building low-cost prosthetic hands', s: 'features', a: 'Avery Rao', p: 'Nov 24', e: 'Nov 24, 3:10 PM' },
                { t: 'Keep the dining halls open later during finals', s: 'opinion', a: 'Editorial Board', p: null, e: 'Dec 2, 8:15 PM' },
              ].map((r) => (
                <div key={r.t} className="nr-row nr-row--article">
                  <StatusIcon published={Boolean(r.p)} />
                  <span className="nr-row__title">{r.t}</span>
                  <span className="nr-row__section">
                    <span className={`nr-dot nr-dot--${r.s}`} />
                    {r.s.charAt(0).toUpperCase() + r.s.slice(1)}
                  </span>
                  <span className="nr-row__muted nr-row__authors">{r.a}</span>
                  <span className="nr-row__muted nr-row__date">{r.p ?? 'Not published'}</span>
                  <span className="nr-row__muted nr-row__edited">{r.e}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-6">
            <div>
              <Label>
                Card · <Code>nr-card</Code> <Code>nr-card__head</Code> <Code>nr-card__body</Code> · stacked bar <Code>nr-stackbar</Code> <Code>nr-legend</Code>
              </Label>
              <section className="nr-card">
                <header className="nr-card__head">
                  <h2>Polymer version rollout</h2>
                </header>
                <div className="nr-card__body">
                  <p className="nr-muted">14 unretired users across 2 versions</p>
                  <div className="nr-stackbar">
                    <span style={{ width: '93%', background: 'var(--nr-blue)' }} />
                    <span style={{ width: '7%', background: 'var(--nr-green)' }} />
                  </div>
                  <ul className="nr-legend">
                    <li>
                      <span className="nr-legend__swatch" style={{ background: 'var(--nr-blue)' }} />
                      <span className="nr-legend__label">0.0.0</span>
                      <span className="nr-legend__value">13</span>
                    </li>
                    <li>
                      <span className="nr-legend__swatch" style={{ background: 'var(--nr-green)' }} />
                      <span className="nr-legend__label">2.0.0 “Forest”</span>
                      <span className="nr-legend__value">1</span>
                    </li>
                  </ul>
                </div>
              </section>
            </div>
            <div>
              <Label>
                Empty state · <Code>nr-empty</Code>
              </Label>
              <div className="nr-empty">No articles match. Try a different word.</div>
            </div>
          </div>

          {/* Sidebar */}
          <H2 id="sidebar" note="components/Newsroom/Nav. Same collections, groups and permissions as Payload’s own sidebar.">
            Sidebar
          </H2>
          <div className="flex gap-6">
            <div className="w-(--nr-nav-width) shrink-0 border border-(--nr-line) bg-(--nr-side) p-2.5">
              <div className="flex flex-col gap-px">
                <span className="nr-nav__link nr-nav__link--active">
                  <Icon name="home" size={15} /> Home
                </span>
              </div>
              <div className="nr-nav__group">
                <div className="nr-nav__group-label">Collections</div>
                {[
                  ['doc', 'Articles'],
                  ['photo', 'Media'],
                  ['columns', 'News Layout'],
                ].map(([icon, label]) => (
                  <span key={label} className="nr-nav__link">
                    <Icon name={icon} size={15} />
                    <span className="nr-nav__label">{label}</span>
                  </span>
                ))}
                <span className="nr-nav__link nr-nav__link--child">Senate page</span>
                <span className="nr-nav__link nr-nav__link--child">Executive Board page</span>
              </div>
              <div className="nr-nav__account">
                <span className="nr-nav__me">
                  <span className="nr-avatar">AS</span>
                  <span className="nr-nav__me-text">
                    <span className="nr-nav__me-name">Anthony Santiago</span>
                    <span className="nr-nav__me-role">Editor in chief</span>
                  </span>
                </span>
                <span className="nr-nav__logout">
                  <Icon name="logout" size={15} />
                </span>
              </div>
            </div>
            <ul className="nr-muted list-disc space-y-1.5 pl-5 leading-relaxed">
              <li>Active item: <Code>nr-nav__link--active</Code> (gray fill, dark text and icon).</li>
              <li>Group labels come from each collection’s <Code>admin.group</Code>.</li>
              <li>Senate and Executive Board sit under News Layout as child links.</li>
              <li>The account row links to your profile; the icon logs out.</li>
              <li>At 1440px wide and below, Payload hides the sidebar until the menu button is pressed.</li>
            </ul>
          </div>

          {/* Icons */}
          <H2 id="icons" note="components/Newsroom/Icon.tsx · stroke icons on a 24-unit grid, drawn at 15–16px.">
            Icons
          </H2>
          <div className="grid grid-cols-8 gap-2">
            {ICON_NAMES.map((name) => (
              <div key={name} className="flex flex-col items-center gap-2 border border-(--nr-line) px-1 py-3 text-(--nr-text-2)">
                <Icon name={name} size={18} />
                <span className="font-(family-name:--nr-mono) text-[10.5px] text-(--nr-text-3)">{name}</span>
              </div>
            ))}
          </div>

          {/* Files */}
          <H2 id="files">Files and gotchas</H2>
          <div className="nr-table">
            {[
              ['components/Newsroom/tokens.css', 'Every color and size (--nr-*)'],
              ['components/Newsroom/payload-theme.css', 'Points Payload’s own variables at the tokens, so stock screens match'],
              ['components/Newsroom/newsroom.css', 'The components on this page, plus the release-notes splash'],
              ['components/Newsroom/Nav/', 'The sidebar (admin.components.Nav)'],
              ['components/Newsroom/Today/', 'The landing page (views.dashboard)'],
              ['components/Newsroom/routes.ts', 'NEWSROOM = /newsroom; use it for links'],
            ].map(([file, what]) => (
              <div key={file} className="grid grid-cols-[300px_minmax(0,1fr)] gap-4 border-b border-(--nr-line) px-4 py-2.5 last:border-0">
                <span className="font-(family-name:--nr-mono) text-[11.5px]">{file}</span>
                <span className="text-(--nr-text-2)">{what}</span>
              </div>
            ))}
          </div>
          <ul className="nr-muted mt-4 list-disc space-y-1.5 pl-5 leading-relaxed">
            <li>
              Payload’s config keeps the default admin route (<Code>/admin</Code>); the app serves it at <Code>/newsroom</Code>. Build links with{' '}
              <Code>NEWSROOM</Code>, not <Code>payload.config.routes.admin</Code>.
            </li>
            <li>
              After adding a component path to the Payload config, run <Code>pnpm exec payload generate:importmap</Code>.
            </li>
            <li>Override Payload’s variables in payload-theme.css, never in component CSS.</li>
          </ul>
        </main>
      </div>
    </div>
  )
}
