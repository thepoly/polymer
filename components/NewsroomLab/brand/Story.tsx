import React from 'react'
import { Photo } from '../Chrome'
import { Icon } from '../Icon'
import { story } from '../data'
import { PbButton, PbRail, PbStatus } from './Shell'

function PanelHead({ children, aside }: { children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <div className="flex items-end justify-between border-b-4 border-(--pb-black) pb-1">
      <h3 className="pb-display text-[26px]">{children}</h3>
      {aside}
    </div>
  )
}

export function BrandStory() {
  const done = story.checklist.filter((c) => c.done).length
  return (
    <div className="pb flex min-h-screen">
      <PbRail active="Stories" />

      <div className="min-w-0 flex-1">
        {/* Top bar */}
        <div className="sticky top-0 z-20 flex h-[72px] items-center gap-5 border-b-4 border-(--pb-red) bg-white px-10">
          <span className="flex cursor-pointer items-center gap-1 text-[13px] font-bold tracking-[0.1em] text-(--pb-gray) uppercase hover:text-(--pb-black)">
            <Icon name="back" size={15} stroke={2.2} /> Budget
          </span>
          <span className="pb-display text-[30px]">
            <span className="text-(--pb-red)">{story.section}</span> / {story.kicker}
          </span>
          <PbStatus status={story.status} />
          <span className="text-[12.5px] text-(--pb-gray)">{story.saved}</span>
          <div className="ml-auto flex items-center gap-2">
            <PbButton variant="outline" icon="eye">
              Preview
            </PbButton>
            <PbButton>Send to copy</PbButton>
            <PbButton variant="red">Publish</PbButton>
          </div>
        </div>

        <div className="grid grid-cols-[minmax(0,1fr)_360px]">
          {/* Writing surface */}
          <div className="px-14 pt-10 pb-28">
            <div className="mx-auto max-w-[780px]">
              <div className="mb-8 flex items-center gap-3 bg-(--pb-off) px-4 py-3 text-[13px]">
                <Icon name="docs" size={18} className="text-(--pb-red)" />
                <span>
                  <strong>Pasted from Google Docs</strong> · “Senate budget FINAL v3” · 1 hr ago
                </span>
                <span className="pb-display ml-auto cursor-pointer text-[18px] text-(--pb-red)">Open doc →</span>
              </div>

              <div className="pb-display text-[26px] text-(--pb-red)">{story.kicker}</div>
              <h1 className="pb-serif mt-1 text-[52px] leading-[1.0] font-bold tracking-[-0.015em]">{story.title}</h1>
              <p className="pb-serif mt-4 text-[22px] leading-snug text-[#444]">{story.dek}</p>
              <div className="mt-5 flex items-center gap-2">
                {story.byline.map((b) => (
                  <span key={b} className="pb-display bg-(--pb-black) px-2.5 pt-1 text-[18px] text-white">
                    {b}
                  </span>
                ))}
                <span className="pb-display flex h-8 w-8 cursor-pointer items-center justify-center border-2 border-dashed border-(--pb-line) text-[20px] text-(--pb-gray)">
                  +
                </span>
              </div>

              <figure className="mt-8">
                <Photo name={story.image} large className="aspect-[16/9] w-full" sizes="780px" />
                <figcaption className="mt-2 flex justify-between gap-6 border-b border-(--pb-line) pb-3 text-[13.5px]">
                  <span className="pb-serif text-[15px] leading-snug">{story.caption}</span>
                  <span className="shrink-0 text-[11.5px] font-bold tracking-[0.12em] text-(--pb-gray) uppercase">{story.credit}</span>
                </figcaption>
              </figure>

              <div className="sticky top-[84px] z-10 mt-8 flex items-center gap-1 bg-(--pb-black) p-1.5 text-white">
                {['bold', 'italic', 'heading', 'quote', 'list', 'link', 'image'].map((t) => (
                  <span key={t} className="flex h-8 w-8 cursor-pointer items-center justify-center hover:bg-(--pb-red)">
                    <Icon name={t} size={16} stroke={2} />
                  </span>
                ))}
                <span className="pb-display ml-auto pr-3 text-[18px] text-white/70">
                  <span className="text-white">{story.words}</span> / {story.target} words
                </span>
              </div>

              <div className="pb-serif mt-6 text-[19.5px] leading-[1.6]">
                {story.body.map((b, i) => {
                  if (b.kind === 'h') return <h2 key={i} className="pb-display mt-9 mb-2 text-[34px]">{b.text}</h2>
                  if (b.kind === 'quote')
                    return (
                      <blockquote key={i} className="my-9 bg-(--pb-red) px-8 py-7 text-white">
                        <p className="text-[27px] leading-snug font-semibold">“{b.text}”</p>
                        <footer className="pb-display mt-3 text-[20px] text-white/80">— {b.who}</footer>
                      </blockquote>
                    )
                  return (
                    <p key={i} className="mb-5">
                      {b.text}
                    </p>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Panel */}
          <aside className="border-l border-(--pb-line) bg-(--pb-off) px-7 pt-8 pb-24">
            <div className="sticky top-[96px] space-y-9">
              <div>
                <PanelHead aside={<span className="pb-display text-[20px] text-(--pb-red)">{done}/{story.checklist.length}</span>}>
                  Before it runs
                </PanelHead>
                <ul className="mt-3 space-y-2">
                  {story.checklist.map((c) => (
                    <li key={c.label} className="flex items-center gap-3 text-[14px]">
                      <span className={`flex h-5 w-5 shrink-0 items-center justify-center ${c.done ? 'bg-(--pb-black) text-white' : 'border-2 border-(--pb-black)'}`}>
                        {c.done && <Icon name="check" size={14} stroke={3} />}
                      </span>
                      <span className={c.done ? 'text-(--pb-gray)' : 'font-bold'}>{c.label}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <PanelHead>Publishing</PanelHead>
                <dl className="mt-3 space-y-3 text-[14px]">
                  {[
                    ['Section', 'News'],
                    ['Editor', 'Elena Marsh'],
                    ['Goes live', 'When I publish'],
                  ].map(([k, v]) => (
                    <div key={k} className="flex justify-between border-b border-(--pb-line) pb-2">
                      <dt className="text-[11.5px] font-bold tracking-[0.12em] text-(--pb-gray) uppercase">{k}</dt>
                      <dd className="font-bold">{v}</dd>
                    </div>
                  ))}
                  <div className="border-b border-(--pb-line) pb-2">
                    <dt className="text-[11.5px] font-bold tracking-[0.12em] text-(--pb-gray) uppercase">Web address</dt>
                    <dd className="mt-1 text-[12.5px] break-all">{story.url}</dd>
                  </div>
                </dl>
              </div>

              <div>
                <PanelHead>Front page</PanelHead>
                <div className="mt-3 space-y-2">
                  <div className="flex items-center justify-between bg-white px-4 py-3 text-[14px] font-bold">
                    Offer to the homepage
                    <span className="pb-display bg-(--pb-black) px-2 pt-0.5 text-[16px] text-white">On</span>
                  </div>
                  <div className="flex items-center justify-between bg-(--pb-red) px-4 py-3 text-[14px] font-bold text-white">
                    <span className="flex items-center gap-2">
                      <Icon name="bolt" size={16} stroke={2.2} /> Breaking: push alert
                    </span>
                    <span className="pb-display border-2 border-white px-2 pt-0.5 text-[16px]">Off</span>
                  </div>
                </div>
              </div>

              <div>
                <PanelHead>Notes</PanelHead>
                <div className="mt-3 space-y-3">
                  {story.notes.map((n) => (
                    <div key={n.text} className="bg-white p-3.5">
                      <div className="text-[12px] font-bold tracking-[0.08em] uppercase">
                        {n.who} <span className="font-normal text-(--pb-gray) normal-case">· {n.when}</span>
                      </div>
                      <p className="pb-serif mt-1 text-[15.5px] leading-snug">{n.text}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}
