import React from 'react'
import { Photo } from '../Chrome'
import { Icon } from '../Icon'
import { activity, budget, counts, edition, homepage, inbox, me, needsMe, PHOTO_LABEL, recentlyPublished, SECTIONS, STATUS_LABEL } from '../data'
import { QiAvatar, QiButton, QiSidebar, QiStatusIcon, QiTopbar, sectionDot } from './Shell'

function Card({ title, action, children }: { title: string; action?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-lg border border-(--qi-line) bg-white">
      <header className="flex items-center justify-between border-b border-(--qi-line) px-4 py-2.5">
        <h2 className="text-[12.5px] font-medium">{title}</h2>
        {action && <span className="cursor-pointer text-[12px] text-(--qi-text-3) hover:text-(--qi-text)">{action}</span>}
      </header>
      {children}
    </section>
  )
}

export function QuietToday() {
  return (
    <div className="qi flex min-h-screen">
      <QiSidebar active="Today" />

      <div className="min-w-0 flex-1">
        <QiTopbar
          right={
            <>
              <span className="flex h-7 items-center gap-1.5 rounded-md bg-[#fdf2f3] px-2.5 text-[12px] font-medium text-(--qi-red)">
                <Icon name="clock" size={13} /> To press in {edition.toPress}
              </span>
              <QiButton icon="upload">Upload</QiButton>
              <QiButton primary icon="plus">
                New story
              </QiButton>
            </>
          }
        >
          <span className="font-medium">Today</span>
          <span className="text-(--qi-text-3)">
            · Vol. {edition.volume}, No. {edition.issue} · {edition.shortDate}
          </span>
        </QiTopbar>

        <div className="mx-auto grid max-w-[1320px] grid-cols-[1fr_320px] gap-6 px-6 pt-6 pb-24">
          <div className="min-w-0">
            <h1 className="text-[20px] font-semibold tracking-[-0.01em]">Good evening, {me.first}</h1>
            <p className="mt-0.5 text-(--qi-text-2)">Production night. 6 stories are with editors and 7 are waiting on photos.</p>

            <div className="mt-5 grid grid-cols-4 gap-3">
              {[
                { n: counts.total, l: 'On the budget', sub: '4 sections' },
                { n: counts.inEdit, l: 'With editors', sub: '2 at copy desk' },
                { n: counts.ready, l: 'Ready or live', sub: '1 published' },
                { n: counts.photosMissing, l: 'Waiting on photos', sub: '3 assigned' },
              ].map((s) => (
                <div key={s.l} className="rounded-lg border border-(--qi-line) px-4 py-3">
                  <div className="text-[12px] text-(--qi-text-2)">{s.l}</div>
                  <div className="mt-1 text-[24px] font-semibold tracking-[-0.02em] tabular-nums">{s.n}</div>
                  <div className="text-[11.5px] text-(--qi-text-3)">{s.sub}</div>
                </div>
              ))}
            </div>

            {/* Budget */}
            <div className="mt-7 flex items-center gap-2">
              <h2 className="text-[13px] font-medium">Tonight’s budget</h2>
              <span className="text-(--qi-text-3)">{budget.length}</span>
              <div className="ml-auto flex items-center gap-1.5 text-[12px] text-(--qi-text-2)">
                <span className="flex h-6 items-center gap-1 rounded-md border border-(--qi-line) px-2">
                  Group: Section <Icon name="down" size={12} />
                </span>
                <span className="flex h-6 items-center gap-1 rounded-md border border-(--qi-line) px-2">
                  Display <Icon name="down" size={12} />
                </span>
              </div>
            </div>

            <div className="mt-2 overflow-hidden rounded-lg border border-(--qi-line)">
              {SECTIONS.map((section) => {
                const rows = budget.filter((s) => s.section === section)
                return (
                  <div key={section}>
                    <div className="flex items-center gap-2 border-b border-(--qi-line) bg-(--qi-side) px-3 py-1.5 text-[12px] font-medium">
                      <span className="h-2 w-2 rounded-[3px]" style={{ background: sectionDot(section) }} />
                      {section}
                      <span className="font-normal text-(--qi-text-3)">{rows.length}</span>
                      <Icon name="plus" size={13} className="ml-auto text-(--qi-text-3)" />
                    </div>
                    {rows.map((s) => (
                      <div
                        key={s.id}
                        className="grid h-9 cursor-pointer grid-cols-[16px_minmax(0,1fr)_118px_74px_68px_44px] items-center gap-3 border-b border-(--qi-line) px-3 last:border-b-0 hover:bg-(--qi-side)"
                      >
                        <QiStatusIcon status={s.status} />
                        <span className="flex min-w-0 items-center gap-2">
                          <span className="truncate">{s.title}</span>
                          <span className="shrink-0 rounded border border-(--qi-line) px-1.5 py-px text-[11px] text-(--qi-text-2)">{s.kicker}</span>
                        </span>
                        <span className="flex items-center gap-1.5 truncate text-(--qi-text-2)">
                          <QiAvatar name={s.writer} size={18} />
                          <span className="truncate">{s.writer}</span>
                        </span>
                        <span className={`flex items-center gap-1 text-[12px] ${s.photo === 'set' ? 'text-(--qi-text-2)' : s.photo === 'none' ? 'text-(--qi-text-3)' : 'text-(--qi-amber)'}`}>
                          <Icon name="photo" size={13} /> {PHOTO_LABEL[s.photo].replace('Photo ', '').replace('Photos ', '')}
                        </span>
                        <span className="qi-mono text-right text-[11.5px] text-(--qi-text-3)">
                          {s.words}/{s.target}
                        </span>
                        <span className="text-right text-[12px] text-(--qi-text-3)">{s.updated.replace(' ago', '')}</span>
                      </div>
                    ))}
                  </div>
                )
              })}
            </div>

            <div className="mt-7 flex items-center gap-2">
              <h2 className="text-[13px] font-medium">Recently published</h2>
              <span className="ml-auto cursor-pointer text-[12px] text-(--qi-text-3)">View all</span>
            </div>
            <div className="mt-2 overflow-hidden rounded-lg border border-(--qi-line)">
              {recentlyPublished.map((r) => (
                <div key={r.title} className="grid h-9 grid-cols-[20px_minmax(0,1fr)_140px_100px_70px] items-center gap-3 border-b border-(--qi-line) px-3 last:border-0 hover:bg-(--qi-side)">
                  <span className="h-2 w-2 rounded-[3px]" style={{ background: sectionDot(r.section) }} />
                  <span className="truncate">{r.title}</span>
                  <span className="truncate text-(--qi-text-2)">{r.who}</span>
                  <span className="text-[12px] text-(--qi-text-3)">{r.when}</span>
                  <span className="qi-mono text-right text-[11.5px] text-(--qi-text-2)">{r.views}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Right column */}
          <div className="space-y-4">
            <Card title="Needs you" action={`${needsMe.length}`}>
              <ul className="py-1">
                {needsMe.map((s) => (
                  <li key={s.id} className="flex cursor-pointer items-start gap-2.5 px-4 py-2 hover:bg-(--qi-side)">
                    <span className="mt-0.5">
                      <QiStatusIcon status={s.status} />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate">{s.title}</span>
                      <span className="text-[11.5px] text-(--qi-text-3)">
                        {STATUS_LABEL[s.status]} · {s.writer} · {s.updated}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </Card>

            <Card title="Homepage" action="Edit">
              <div className="p-3">
                <div className="flex gap-3">
                  <Photo name={homepage.lead.image} className="aspect-[3/2] w-[110px] shrink-0 rounded-md" sizes="110px" />
                  <div className="min-w-0">
                    <div className="text-[11px] font-medium text-(--qi-text-3)">Lead</div>
                    <div className="leading-snug font-medium">{homepage.lead.title}</div>
                    <div className="mt-0.5 text-[11.5px] text-(--qi-text-3)">{homepage.lead.since}</div>
                  </div>
                </div>
                <ol className="mt-3 space-y-1.5">
                  {homepage.slots.map((s, i) => (
                    <li key={s.title} className="flex gap-2 text-[12.5px]">
                      <span className="qi-mono w-3 text-[11px] text-(--qi-text-3)">{i + 2}</span>
                      <span className="truncate text-(--qi-text-2)">{s.title}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </Card>

            <Card title="Activity">
              <ul className="relative px-4 py-3">
                <span className="absolute top-5 bottom-5 left-[25px] w-px bg-(--qi-line)" />
                {activity.map((a) => (
                  <li key={a.target + a.when} className="relative mb-3 flex gap-2.5 last:mb-0">
                    <QiAvatar name={a.who} size={20} />
                    <span className="min-w-0 text-[12.5px] leading-snug text-(--qi-text-2)">
                      <span className="font-medium text-(--qi-text)">{a.who}</span> {a.what} <span className="text-(--qi-text)">{a.target}</span>
                      <span className="text-(--qi-text-3)"> · {a.when}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </Card>

            <Card title="Inbox" action="Open">
              <div className="grid grid-cols-3 divide-x divide-(--qi-line) py-3 text-center">
                <div>
                  <div className="text-[18px] font-semibold tabular-nums">{inbox.letters}</div>
                  <div className="text-[11.5px] text-(--qi-text-3)">Letters</div>
                </div>
                <div>
                  <div className="text-[18px] font-semibold tabular-nums">{inbox.opEds}</div>
                  <div className="text-[11.5px] text-(--qi-text-3)">Op-eds</div>
                </div>
                <div>
                  <div className="text-[18px] font-semibold tabular-nums">{inbox.newsletter}</div>
                  <div className="text-[11.5px] text-(--qi-text-3)">Signups</div>
                </div>
              </div>
            </Card>

            <div className="flex items-center justify-between rounded-lg border border-[#f3c9ce] bg-[#fdf5f6] px-4 py-3">
              <span>
                <span className="block text-[12.5px] font-medium text-(--qi-red)">Breaking news</span>
                <span className="text-[11.5px] text-(--qi-text-2)">Publish and push to every phone</span>
              </span>
              <span className="flex h-7 items-center gap-1 rounded-md bg-(--qi-red) px-2.5 text-[12px] font-medium text-white">
                <Icon name="bolt" size={13} /> Start
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
