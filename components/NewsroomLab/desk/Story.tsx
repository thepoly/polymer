import React from 'react'
import { Photo } from '../Chrome'
import { Icon } from '../Icon'
import { story } from '../data'
import { PD_STATUS, PdLabel, PdRail, PdSectionTag, PdTopbar } from './Shell'

const STEPS = ['drafting', 'editing', 'copy', 'ready'] as const

export function DeskStory() {
  const done = story.checklist.filter((c) => c.done).length
  return (
    <div className="pd min-h-screen">
      <PdTopbar />
      <div className="flex">
        <PdRail active="Stories" />

        <div className="min-w-0 flex-1">
          {/* Story bar */}
          <div className="sticky top-12 z-20 flex h-12 items-center gap-4 border-b border-(--pd-line) bg-(--pd-bg) px-5">
            <span className="flex cursor-pointer items-center gap-1 text-[12px] text-(--pd-text-3) hover:text-(--pd-text)">
              <Icon name="back" size={14} /> Board
            </span>
            <PdSectionTag section={story.section} />
            <span className="pd-mono text-[12px] text-(--pd-text-2)">{story.slug}</span>

            <div className="mx-auto flex overflow-hidden rounded border border-(--pd-line)">
              {STEPS.map((s) => {
                const on = s === story.status
                return (
                  <span
                    key={s}
                    className={`pd-cond cursor-pointer border-r border-(--pd-line) px-3 py-1 text-[11px] font-semibold tracking-[0.12em] last:border-0 ${on ? 'text-(--pd-bg)' : 'text-(--pd-text-3) hover:text-(--pd-text-2)'}`}
                    style={on ? { background: PD_STATUS[s].color } : undefined}
                  >
                    {PD_STATUS[s].label}
                  </span>
                )
              })}
            </div>

            <span className="pd-mono flex items-center gap-1.5 text-[11px] text-(--pd-green)">
              <span className="h-1.5 w-1.5 rounded-full bg-(--pd-green)" /> SAVED 2M
            </span>
            <button className="flex h-8 items-center gap-1.5 rounded border border-(--pd-line-2) px-3 text-[12.5px] text-(--pd-text-2) hover:text-(--pd-text)">
              <Icon name="eye" size={14} /> Preview
            </button>
            <button className="pd-cond flex h-8 items-center rounded bg-(--pd-red) px-4 text-[12.5px] font-semibold tracking-[0.12em] text-white">PUBLISH</button>
          </div>

          <div className="grid grid-cols-[minmax(0,1fr)_400px_300px]">
            {/* Editor */}
            <div className="border-r border-(--pd-line) px-10 pt-7 pb-28">
              <div className="mx-auto max-w-[680px]">
                <div className="flex items-center gap-1 rounded border border-(--pd-line) bg-(--pd-panel) p-1 text-(--pd-text-2)">
                  {['bold', 'italic', 'heading', 'quote', 'list', 'link', 'image'].map((t) => (
                    <span key={t} className="flex h-7 w-7 items-center justify-center rounded hover:bg-(--pd-panel-2) hover:text-(--pd-text)">
                      <Icon name={t} size={15} />
                    </span>
                  ))}
                  <span className="pd-mono ml-auto pr-2 text-[11px] text-(--pd-text-3)">
                    {story.words}/{story.target}W · 4 MIN READ
                  </span>
                </div>

                <div className="mt-6 space-y-4">
                  <div>
                    <PdLabel>KICKER</PdLabel>
                    <div className="mt-1 text-[14px] text-(--pd-amber)">{story.kicker}</div>
                  </div>
                  <div>
                    <div className="flex justify-between">
                      <PdLabel>HEADLINE</PdLabel>
                      <span className="pd-mono text-[10.5px] text-(--pd-green)">{story.title.length}/70</span>
                    </div>
                    <h1 className="mt-1 text-[28px] leading-tight font-semibold">{story.title}</h1>
                  </div>
                  <div>
                    <PdLabel>SUMMARY</PdLabel>
                    <p className="mt-1 text-[15px] leading-relaxed text-(--pd-text-2)">{story.dek}</p>
                  </div>
                  <div>
                    <PdLabel>BYLINE</PdLabel>
                    <div className="mt-1.5 flex gap-1.5">
                      {story.byline.map((b) => (
                        <span key={b} className="rounded border border-(--pd-line-2) bg-(--pd-panel-2) px-2 py-0.5 text-[12.5px]">
                          {b}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="mt-6 flex gap-3 rounded border border-(--pd-line) bg-(--pd-panel) p-2">
                  <Photo name={story.image} className="aspect-[3/2] w-[150px] shrink-0 rounded-sm" sizes="150px" />
                  <div className="min-w-0 py-0.5 text-[12.5px]">
                    <PdLabel>LEAD PHOTO</PdLabel>
                    <p className="mt-1 leading-snug text-(--pd-text-2)">{story.caption}</p>
                    <p className="pd-mono mt-1 text-[11px] text-(--pd-text-3)">{story.credit}</p>
                  </div>
                </div>

                <div className="mt-7 border-t border-(--pd-line) pt-6 text-[15.5px] leading-[1.75] text-[#d4d8de]">
                  {story.body.map((b, i) => {
                    if (b.kind === 'h') return <h2 key={i} className="mt-7 mb-2 text-[17px] font-semibold text-(--pd-text)">{b.text}</h2>
                    if (b.kind === 'quote')
                      return (
                        <blockquote key={i} className="my-5 border-l-2 border-(--pd-amber) pl-4 text-(--pd-text)">
                          “{b.text}” <span className="pd-mono block pt-1 text-[11px] text-(--pd-text-3)">— {b.who}</span>
                        </blockquote>
                      )
                    return (
                      <p key={i} className="mb-4">
                        {i === 5 ? (
                          <>
                            Beyond the two club lines, most of the budget is unchanged. The largest increases go to the Union’s building operations, where{' '}
                            <span className="border-b-2 border-(--pd-amber) bg-[rgba(245,177,61,0.12)]">utility costs rose 11 percent</span>, and to the late-night
                            programming series that started this fall.
                          </>
                        ) : (
                          b.text
                        )}
                      </p>
                    )
                  })}
                </div>
              </div>
            </div>

            {/* Live preview */}
            <div className="border-r border-(--pd-line) bg-[#08090b] px-6 pt-6">
              <div className="sticky top-30">
                <div className="mb-3 flex items-center justify-between">
                  <PdLabel>LIVE PREVIEW</PdLabel>
                  <span className="flex overflow-hidden rounded border border-(--pd-line) text-[10.5px]">
                    <span className="pd-cond bg-(--pd-panel-2) px-2 py-0.5 font-semibold tracking-[0.12em]">PHONE</span>
                    <span className="pd-cond px-2 py-0.5 font-semibold tracking-[0.12em] text-(--pd-text-3)">DESKTOP</span>
                  </span>
                </div>
                <div className="mx-auto w-[330px] overflow-hidden rounded-[28px] border-[6px] border-[#2a2f36] bg-white text-[#111]">
                  <div className="flex items-center justify-between border-b border-[#e5e5e5] px-4 py-2.5">
                    <span className="np-serif text-[15px] font-bold">The Polytechnic</span>
                    <span className="text-[10px] font-semibold tracking-[0.14em] text-[#d6001c]">NEWS</span>
                  </div>
                  <div className="h-[560px] overflow-hidden px-4 pt-4">
                    <div className="text-[10px] font-semibold tracking-[0.14em] text-[#d6001c] uppercase">{story.kicker}</div>
                    <div className="np-serif mt-1 text-[24px] leading-[1.08] font-semibold">{story.title}</div>
                    <div className="np-serif mt-2 text-[14px] leading-snug text-[#555] italic">{story.dek}</div>
                    <div className="mt-2 text-[9.5px] font-semibold tracking-[0.12em] text-[#d6001c] uppercase">By Jamie Liu and Owen Delgado</div>
                    <Photo name={story.image} className="mt-3 -mx-4 aspect-[3/2]" sizes="330px" />
                    <p className="np-serif mt-3 text-[14.5px] leading-[1.55]">{story.body[0].text}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Inspector */}
            <aside className="px-4 pt-5">
              <div className="flex items-center justify-between">
                <PdLabel>PREFLIGHT</PdLabel>
                <span className="pd-mono text-[11px] text-(--pd-amber)">
                  {done}/{story.checklist.length}
                </span>
              </div>
              <ul className="mt-2 space-y-1">
                {story.checklist.map((c) => (
                  <li key={c.label} className="pd-mono flex items-center gap-2 text-[11.5px]">
                    <span style={{ color: c.done ? 'var(--pd-green)' : 'var(--pd-red)' }}>{c.done ? '✓' : '✕'}</span>
                    <span className={c.done ? 'text-(--pd-text-3)' : 'text-(--pd-text)'}>{c.label}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-5 space-y-2.5 border-t border-(--pd-line) pt-4 text-[12.5px]">
                {[
                  ['SECTION', 'News'],
                  ['EDITOR', 'Elena Marsh'],
                  ['PUBLISH', 'On click'],
                  ['URL', `/news/2026/12/${story.slug}`],
                ].map(([k, v]) => (
                  <div key={k} className="grid grid-cols-[72px_1fr] items-baseline gap-2">
                    <PdLabel>{k}</PdLabel>
                    <span className={`truncate ${k === 'URL' ? 'pd-mono text-[11px] text-(--pd-text-2)' : ''}`}>{v}</span>
                  </div>
                ))}
              </div>

              <div className="mt-5 space-y-2 border-t border-(--pd-line) pt-4">
                <div className="flex items-center justify-between rounded border border-(--pd-line) px-3 py-2 text-[12.5px]">
                  Homepage candidate
                  <span className="pd-mono text-[11px] text-(--pd-green)">ON</span>
                </div>
                <div className="flex items-center justify-between rounded border border-(--pd-red)/50 px-3 py-2 text-[12.5px] text-(--pd-red)">
                  <span className="flex items-center gap-1.5">
                    <Icon name="bolt" size={14} /> Breaking push
                  </span>
                  <span className="pd-mono text-[11px]">OFF</span>
                </div>
              </div>

              <div className="mt-5 border-t border-(--pd-line) pt-4">
                <PdLabel>NOTES</PdLabel>
                <div className="mt-2 space-y-2">
                  {story.notes.map((n) => (
                    <div key={n.text} className="rounded border border-(--pd-line) bg-(--pd-panel) p-2.5 text-[12px]">
                      <div className="pd-mono text-[10.5px] text-(--pd-text-3)">
                        {n.initials} · -{n.when.replace(' ', '')}
                      </div>
                      <p className="mt-1 leading-snug text-(--pd-text-2)">{n.text}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-5 border-t border-(--pd-line) pt-4">
                <PdLabel>SOURCE</PdLabel>
                <p className="mt-1.5 flex items-center gap-1.5 text-[12px] text-(--pd-text-2)">
                  <Icon name="docs" size={14} className="text-(--pd-blue)" /> {story.importedFrom.replace('Google Docs: ', '')}
                </p>
              </div>
            </aside>
          </div>
        </div>
      </div>
    </div>
  )
}
