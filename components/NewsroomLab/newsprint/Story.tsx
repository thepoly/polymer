import React from 'react'
import { Photo } from '../Chrome'
import { Icon } from '../Icon'
import { story } from '../data'
import { NpMasthead, NpStatus } from './Shell'

function RailBlock({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-(--np-ink) py-4">
      <h3 className="np-meta mb-3 text-[10px]">{title}</h3>
      {children}
    </section>
  )
}

function Field({ label, value, serif }: { label: string; value: React.ReactNode; serif?: boolean }) {
  return (
    <div className="mb-3 last:mb-0">
      <div className="mb-1 text-[11px] text-(--np-ink-3)">{label}</div>
      <div className={`border-b border-(--np-rule) pb-1 ${serif ? 'np-serif text-[16px]' : 'text-[13.5px]'}`}>{value}</div>
    </div>
  )
}

export function NewsprintStory() {
  return (
    <div className="np min-h-screen pb-24">
      <NpMasthead active="Stories" compact />

      {/* Slug line */}
      <div className="sticky top-0 z-20 border-b border-(--np-ink) bg-(--np-paper)/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1440px] items-center gap-5 px-10 py-2.5">
          <span className="flex cursor-pointer items-center gap-1 text-[13px] text-(--np-ink-2) hover:text-(--np-ink)">
            <Icon name="back" size={14} /> Tonight’s budget
          </span>
          <span className="h-4 w-px bg-(--np-rule)" />
          <span className="np-meta text-[10px] text-(--np-red)">
            {story.section} / {story.kicker}
          </span>
          <NpStatus status={story.status} />
          <span className="text-[12px] text-(--np-ink-3) italic">{story.saved}</span>
          <div className="ml-auto flex items-center gap-2">
            <button className="flex items-center gap-1.5 px-3 py-1.5 text-[13px] hover:bg-(--np-paper-2)">
              <Icon name="eye" size={15} /> Preview
            </button>
            <button className="border border-(--np-ink) px-3 py-1.5 text-[13px] font-semibold hover:bg-(--np-paper-2)">Send to copy desk</button>
            <button className="bg-(--np-red) px-4 py-1.5 text-[13px] font-semibold text-white hover:brightness-95">Publish</button>
            <button className="p-1.5 hover:bg-(--np-paper-2)" aria-label="More">
              <Icon name="more" size={16} />
            </button>
          </div>
        </div>
      </div>

      <main className="mx-auto grid max-w-[1440px] grid-cols-[1fr_340px] gap-12 px-10 pt-8">
        {/* Manuscript */}
        <div>
          <div className="mx-auto max-w-[760px]">
            <div className="mb-3 flex items-center gap-2 text-[12.5px] text-(--np-ink-2)">
              <Icon name="docs" size={15} />
              Pasted from {story.importedFrom} · 1 hr ago
              <span className="ml-auto cursor-pointer underline decoration-(--np-rule) underline-offset-2">Open the doc</span>
            </div>

            <article className="bg-(--np-sheet) px-16 pt-6 pb-16 shadow-[0_1px_0_var(--np-rule),0_10px_30px_-18px_rgba(40,30,10,0.35)]">
              {/* Toolbar */}
              <div className="-mx-16 mb-10 flex items-center gap-1 border-b border-(--np-rule) px-14 pb-3 text-(--np-ink-2)">
                {['bold', 'italic', 'heading', 'quote', 'list', 'link', 'image'].map((t) => (
                  <button key={t} className="p-2 hover:bg-(--np-paper-2) hover:text-(--np-ink)" aria-label={t}>
                    <Icon name={t} size={16} />
                  </button>
                ))}
                <span className="mx-2 h-5 w-px bg-(--np-rule)" />
                <span className="np-meta text-[9.5px] text-(--np-ink-3)">Paragraph</span>
                <span className="ml-auto text-[12px] text-(--np-ink-3) tabular-nums">
                  {story.words} / {story.target} words
                </span>
              </div>

              <div className="np-meta mb-3 text-(--np-red)">{story.kicker}</div>
              <h1 className="np-serif text-[44px] leading-[1.04] font-semibold tracking-[-0.015em]">{story.title}</h1>
              <p className="np-serif mt-4 text-[21px] leading-snug text-(--np-ink-2) italic">{story.dek}</p>
              <div className="np-meta mt-5 text-[10.5px]">
                By {story.byline[0]} and {story.byline[1]}
              </div>

              <figure className="mt-7">
                <Photo name={story.image} large className="aspect-[3/2] w-full" sizes="760px" />
                <figcaption className="mt-2 flex justify-between gap-6 text-[13px] leading-snug text-(--np-ink-2)">
                  <span className="np-serif text-[14.5px]">{story.caption}</span>
                  <span className="np-meta shrink-0 text-[9px] text-(--np-ink-3)">{story.credit}</span>
                </figcaption>
              </figure>

              <div className="np-serif mt-8 text-[19px] leading-[1.6]">
                {story.body.map((b, i) => {
                  if (b.kind === 'h') {
                    return (
                      <h2 key={i} className="np-meta mt-9 mb-3 text-[12px]">
                        {b.text}
                      </h2>
                    )
                  }
                  if (b.kind === 'quote') {
                    return (
                      <blockquote key={i} className="my-8 border-l-[3px] border-(--np-red) pl-6">
                        <p className="text-[25px] leading-snug italic">“{b.text}”</p>
                        <footer className="np-meta mt-2 text-[10px] text-(--np-ink-3)">{b.who}</footer>
                      </blockquote>
                    )
                  }
                  return (
                    <p key={i} className={`mb-5 ${i === 0 ? 'first-letter:float-left first-letter:mt-1 first-letter:mr-1first-letter:text-[64px] first-letter:leading-[0.8] first-letter:font-semibold' : ''}`}>
                      {b.text}
                    </p>
                  )
                })}
              </div>
            </article>
          </div>
        </div>

        {/* Slug sheet */}
        <aside className="pb-10">
          <div className="sticky top-16">
            <div className="mb-4 flex items-end justify-between">
              <div>
                <div className="np-serif text-[40px] leading-none font-semibold tabular-nums">{story.words}</div>
                <div className="np-meta mt-1 text-[9.5px] text-(--np-ink-3)">words of {story.target}</div>
              </div>
              <div className="text-right text-[12px] text-(--np-ink-2)">
                Editor
                <div className="np-serif text-[16px] text-(--np-ink)">Elena Marsh</div>
              </div>
            </div>

            <RailBlock title="Placement">
              <Field label="Section" value="News" serif />
              <Field label="Kicker" value={story.kicker} serif />
              <Field label="Byline" value={story.byline.join(', ')} serif />
              <Field label="Web address" value={<span className="text-[12.5px] text-(--np-ink-2)">{story.url}</span>} />
            </RailBlock>

            <RailBlock title="Front page">
              <label className="mb-2 flex items-center gap-2.5 text-[13.5px]">
                <span className="h-4 w-4 border border-(--np-ink) bg-(--np-ink) text-(--np-paper)">
                  <Icon name="check" size={14} stroke={2.4} />
                </span>
                Offer to the homepage
              </label>
              <label className="flex items-center gap-2.5 text-[13.5px] text-(--np-red)">
                <span className="h-4 w-4 border border-(--np-red)" />
                Breaking news: send a push alert
              </label>
            </RailBlock>

            <RailBlock title="Before it runs">
              <ul>
                {story.checklist.map((c) => (
                  <li key={c.label} className="flex items-center gap-2.5 py-1 text-[13.5px]">
                    <span className={`flex h-4 w-4 items-center justify-center border ${c.done ? 'border-(--np-green) bg-(--np-green) text-white' : 'border-(--np-ink-3)'}`}>
                      {c.done && <Icon name="check" size={12} stroke={2.6} />}
                    </span>
                    <span className={c.done ? 'text-(--np-ink-3) line-through decoration-(--np-rule)' : ''}>{c.label}</span>
                  </li>
                ))}
              </ul>
            </RailBlock>

            <RailBlock title="Editor’s notes">
              {story.notes.map((n) => (
                <div key={n.text} className="mb-3 last:mb-0">
                  <div className="text-[12px]">
                    <span className="font-semibold">{n.who}</span> <span className="text-(--np-ink-3)">· {n.when}</span>
                  </div>
                  <p className="np-serif mt-0.5 text-[15px] leading-snug">{n.text}</p>
                </div>
              ))}
              <div className="np-serif mt-3 border-b border-(--np-rule) pb-1 text-[15px] text-(--np-ink-3) italic">Add a note…</div>
            </RailBlock>

            <RailBlock title="History">
              {story.versions.map((v) => (
                <div key={v.when} className="flex justify-between py-1 text-[12.5px]">
                  <span>
                    <span className="font-semibold">{v.who}</span> <span className="text-(--np-ink-2)">{v.what.charAt(0).toLowerCase() + v.what.slice(1)}</span>
                  </span>
                  <span className="text-(--np-ink-3)">{v.when}</span>
                </div>
              ))}
            </RailBlock>
          </div>
        </aside>
      </main>
    </div>
  )
}
