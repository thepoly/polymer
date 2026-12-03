import React from 'react'
import { Photo } from '../Chrome'
import { Icon } from '../Icon'
import { story, STATUS_LABEL } from '../data'
import { QiAvatar, QiButton, QiSidebar, QiStatusIcon, QiTopbar, sectionDot } from './Shell'

function Prop({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid min-h-8 grid-cols-[96px_1fr] items-center gap-2 text-[12.5px]">
      <span className="text-(--qi-text-3)">{label}</span>
      <span className="flex min-w-0 cursor-pointer items-center gap-1.5 rounded-md px-1.5 py-1 hover:bg-(--qi-hover)">{children}</span>
    </div>
  )
}

function Toggle({ on, red }: { on?: boolean; red?: boolean }) {
  return (
    <span className={`relative inline-block h-[16px] w-[28px] rounded-full ${on ? 'bg-(--qi-text)' : red ? 'bg-[#f1d3d7]' : 'bg-(--qi-line-2)'}`}>
      <span className={`absolute top-[2px] h-3 w-3 rounded-full bg-white shadow ${on ? 'left-[14px]' : 'left-[2px]'}`} />
    </span>
  )
}

export function QuietStory() {
  const done = story.checklist.filter((c) => c.done).length
  return (
    <div className="qi flex min-h-screen">
      <QiSidebar active="Stories" />

      <div className="flex min-w-0 flex-1 flex-col">
        <QiTopbar
          right={
            <>
              <span className="mr-1 text-[12px] text-(--qi-text-3)">{story.saved}</span>
              <QiButton icon="eye">Preview</QiButton>
              <QiButton>Send to copy desk</QiButton>
              <button className="flex h-7 items-center rounded-md bg-(--qi-red) px-3 text-[12.5px] font-medium text-white hover:brightness-95">Publish</button>
              <button className="flex h-7 w-7 items-center justify-center rounded-md text-(--qi-text-2) hover:bg-(--qi-hover)" aria-label="More">
                <Icon name="more" size={15} />
              </button>
            </>
          }
        >
          <span className="flex items-center gap-1.5 text-(--qi-text-2)">
            <span className="h-2 w-2 rounded-[3px]" style={{ background: sectionDot(story.section) }} />
            {story.section}
          </span>
          <Icon name="right" size={12} className="text-(--qi-text-3)" />
          <span className="max-w-[420px] truncate font-medium">{story.title}</span>
        </QiTopbar>

        <div className="flex min-h-0 flex-1">
          {/* Document */}
          <div className="min-w-0 flex-1">
            <div className="mx-auto max-w-[720px] px-10 pt-10 pb-28">
              <div className="mb-6 flex items-center gap-2 rounded-md bg-(--qi-side) px-3 py-2 text-[12px] text-(--qi-text-2)">
                <Icon name="docs" size={14} className="text-(--qi-blue)" />
                Pasted from {story.importedFrom}
                <span className="ml-auto cursor-pointer font-medium text-(--qi-text)">Compare with doc</span>
              </div>

              <div className="text-[12px] font-medium text-(--qi-text-3)">{story.kicker}</div>
              <h1 className="mt-1.5 text-[30px] leading-[1.15] font-semibold tracking-[-0.022em]">{story.title}</h1>
              <p className="mt-3 text-[16px] leading-relaxed text-(--qi-text-2)">{story.dek}</p>
              <div className="mt-4 flex items-center gap-2 text-[12.5px] text-(--qi-text-2)">
                <span className="flex -space-x-1.5">
                  {story.byline.map((b) => (
                    <span key={b} className="rounded-full ring-2 ring-white">
                      <QiAvatar name={b} size={20} />
                    </span>
                  ))}
                </span>
                {story.byline.join(' and ')}
              </div>

              <figure className="mt-7">
                <Photo name={story.image} large className="aspect-[3/2] w-full rounded-lg" sizes="720px" />
                <figcaption className="mt-2 text-[12.5px] text-(--qi-text-2)">
                  {story.caption} <span className="text-(--qi-text-3)">{story.credit}</span>
                </figcaption>
              </figure>

              {/* Floating format bar, as it appears over the highlighted selection below */}
              <div className="relative mt-8">
                <div className="absolute top-[58px] left-[300px] z-10 flex items-center gap-0.5 rounded-lg border border-(--qi-line) bg-white p-1 shadow-[0_6px_20px_-6px_rgba(0,0,0,0.2)]">
                  {['bold', 'italic', 'link', 'heading', 'quote', 'list'].map((t) => (
                    <span key={t} className="flex h-7 w-7 items-center justify-center rounded-md text-(--qi-text-2) hover:bg-(--qi-hover)">
                      <Icon name={t} size={15} />
                    </span>
                  ))}
                  <span className="mx-1 h-4 w-px bg-(--qi-line)" />
                  <span className="flex h-7 items-center gap-1 rounded-md px-2 text-[12px] text-(--qi-text-2) hover:bg-(--qi-hover)">
                    <Icon name="message" size={14} /> Comment
                  </span>
                </div>
              </div>

              <div className="text-[15.5px] leading-[1.75] text-[#26262b]">
                {story.body.map((b, i) => {
                  if (b.kind === 'h') return <h2 key={i} className="mt-8 mb-2 text-[18px] font-semibold tracking-[-0.01em]">{b.text}</h2>
                  if (b.kind === 'quote')
                    return (
                      <blockquote key={i} className="my-6 border-l-2 border-(--qi-text) pl-5">
                        <p className="text-[18px] leading-snug font-medium">“{b.text}”</p>
                        <footer className="mt-1.5 text-[12.5px] text-(--qi-text-3)">{b.who}</footer>
                      </blockquote>
                    )
                  return (
                    <p key={i} className="mb-4">
                      {i === 1 ? (
                        <>
                          The plan holds the student activity fee at its current level for a third straight year.{' '}
                          <span className="rounded-sm bg-[#dbe6fb]">To do it, the Union’s Executive Board cut funding lines for two clubs</span> that had not filed
                          spending reports since the spring, and trimmed the reserve for new club startups by $40,000.
                        </>
                      ) : (
                        b.text
                      )}
                    </p>
                  )
                })}
              </div>
              <div className="mt-4 flex items-center gap-2 text-(--qi-text-3)">
                <span className="flex h-6 w-6 items-center justify-center rounded-md border border-dashed border-(--qi-line-2)">
                  <Icon name="plus" size={13} />
                </span>
                <span className="text-[12.5px]">Type / for photos, galleries, embeds</span>
              </div>
            </div>
          </div>

          {/* Properties */}
          <aside className="w-[320px] shrink-0 border-l border-(--qi-line)">
            <div className="sticky top-12 max-h-[calc(100vh-48px)] overflow-y-auto px-4 py-4">
              <Prop label="Status">
                <QiStatusIcon status={story.status} /> {STATUS_LABEL[story.status]}
              </Prop>
              <Prop label="Section">
                <span className="h-2 w-2 rounded-[3px]" style={{ background: sectionDot(story.section) }} /> {story.section}
              </Prop>
              <Prop label="Kicker">{story.kicker}</Prop>
              <Prop label="Authors">
                {story.byline.map((b) => (
                  <span key={b} className="flex items-center gap-1 rounded-full border border-(--qi-line) py-px pr-2 pl-px text-[12px]">
                    <QiAvatar name={b} size={16} /> {b.split(' ')[0]}
                  </span>
                ))}
              </Prop>
              <Prop label="Editor">
                <QiAvatar name="Elena Marsh" size={18} /> Elena Marsh
              </Prop>
              <Prop label="Publish">
                <Icon name="calendar" size={14} className="text-(--qi-text-3)" /> When I click Publish
              </Prop>
              <Prop label="Address">
                <span className="qi-mono truncate text-[11.5px] text-(--qi-text-2)">/news/2026/12/{story.slug}</span>
              </Prop>

              <div className="my-3 border-t border-(--qi-line)" />

              <div className="flex items-center justify-between py-1.5 text-[12.5px]">
                <span>Offer to homepage</span>
                <Toggle on />
              </div>
              <div className="flex items-center justify-between py-1.5 text-[12.5px]">
                <span className="text-(--qi-red)">Breaking news push</span>
                <Toggle red />
              </div>

              <div className="my-3 border-t border-(--qi-line)" />

              <div className="flex items-center justify-between">
                <span className="text-[12.5px] font-medium">Checklist</span>
                <span className="qi-mono text-[11.5px] text-(--qi-text-3)">
                  {done}/{story.checklist.length}
                </span>
              </div>
              <div className="mt-2 h-1 rounded-full bg-(--qi-hover)">
                <div className="h-1 rounded-full bg-(--qi-green)" style={{ width: `${(done / story.checklist.length) * 100}%` }} />
              </div>
              <ul className="mt-2">
                {story.checklist.map((c) => (
                  <li key={c.label} className="flex items-center gap-2 py-1 text-[12.5px]">
                    <span className={`flex h-3.5 w-3.5 items-center justify-center rounded-[4px] border ${c.done ? 'border-(--qi-text) bg-(--qi-text) text-white' : 'border-(--qi-line-2)'}`}>
                      {c.done && <Icon name="check" size={10} stroke={3} />}
                    </span>
                    <span className={c.done ? 'text-(--qi-text-3)' : ''}>{c.label}</span>
                  </li>
                ))}
              </ul>

              <div className="my-3 border-t border-(--qi-line)" />

              <div className="text-[12.5px] font-medium">Activity</div>
              <ul className="mt-2 space-y-2.5">
                {story.versions
                  .slice()
                  .reverse()
                  .map((v) => (
                    <li key={v.when} className="flex items-center gap-2 text-[12px] text-(--qi-text-2)">
                      <span className="flex h-4 w-4 items-center justify-center">
                        <span className="h-1.5 w-1.5 rounded-full bg-(--qi-line-2)" />
                      </span>
                      <span>
                        <span className="text-(--qi-text)">{v.who}</span> {v.what.charAt(0).toLowerCase() + v.what.slice(1)} · {v.when}
                      </span>
                    </li>
                  ))}
                {story.notes.map((n) => (
                  <li key={n.text} className="rounded-lg border border-(--qi-line) p-2.5">
                    <div className="flex items-center gap-1.5 text-[12px]">
                      <QiAvatar name={n.who} size={16} />
                      <span className="font-medium">{n.who}</span>
                      <span className="text-(--qi-text-3)">{n.when}</span>
                    </div>
                    <p className="mt-1 text-[12.5px] leading-snug">{n.text}</p>
                  </li>
                ))}
              </ul>
              <div className="mt-3 rounded-lg border border-(--qi-line) px-2.5 py-2 text-[12.5px] text-(--qi-text-3)">Leave a comment…</div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}
