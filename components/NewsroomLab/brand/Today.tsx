import React from 'react'
import { Photo } from '../Chrome'
import { Icon } from '../Icon'
import { activity, budget, counts, edition, homepage, inbox, me, needsMe, SECTIONS } from '../data'
import { PbButton, PbRail, PbStatus } from './Shell'

export function BrandToday() {
  return (
    <div className="pb flex min-h-screen">
      <PbRail active="Today" />

      <main className="min-w-0 flex-1 pb-24">
        {/* Hero */}
        <section className="relative overflow-hidden bg-(--pb-red) px-12 pt-10 pb-0 text-white">
          <div className="flex items-start justify-between">
            <div>
              <div className="text-[13px] font-bold tracking-[0.18em] uppercase opacity-80">
                Good evening, {me.first} · {edition.date}
              </div>
              <h1 className="pb-display mt-3 text-[118px]">Issue {edition.issue} tonight</h1>
            </div>
            <div className="flex gap-2 pt-2">
              <button className="pb-display flex h-11 items-center gap-2 bg-white px-5 pt-1 text-[21px] text-(--pb-black)">
                <Icon name="plus" size={18} stroke={2.4} className="-mt-1" /> New story
              </button>
              <button className="pb-display flex h-11 items-center gap-2 border-2 border-white px-5 pt-1 text-[21px] text-white">
                <Icon name="upload" size={18} stroke={2.2} className="-mt-1" /> Photos
              </button>
            </div>
          </div>
          <div className="mt-6 grid grid-cols-5 border-t-2 border-white/40">
            {[
              { n: edition.toPress, l: 'To press' },
              { n: counts.total, l: 'On the budget' },
              { n: counts.inEdit, l: 'With editors' },
              { n: counts.ready, l: 'Ready or live' },
              { n: counts.photosMissing, l: 'Need photos' },
            ].map((s, i) => (
              <div key={s.l} className={`py-5 ${i ? 'border-l-2 border-white/40 pl-6' : ''}`}>
                <div className="pb-display text-[64px]">{s.n}</div>
                <div className="mt-1 text-[12px] font-bold tracking-[0.16em] uppercase opacity-85">{s.l}</div>
              </div>
            ))}
          </div>
          <PolyMark />
        </section>

        <div className="grid grid-cols-[1fr_380px] gap-10 px-12 pt-10">
          <div className="min-w-0">
            {/* Needs you */}
            <h2 className="pb-display text-[44px]">Waiting on you</h2>
            <ul className="mt-3 border-t-4 border-(--pb-black)">
              {needsMe.map((s) => (
                <li key={s.id} className="group grid cursor-pointer grid-cols-[110px_1fr_150px_100px] items-center gap-4 border-b border-(--pb-line) py-3.5">
                  <span className="pb-display text-[20px] text-(--pb-red)">{s.section}</span>
                  <span className="pb-serif text-[20px] leading-tight font-semibold group-hover:text-(--pb-red)">{s.title}</span>
                  <span className="text-[13.5px] text-(--pb-gray)">{s.writer}</span>
                  <span className="text-right">
                    <PbStatus status={s.status} />
                  </span>
                </li>
              ))}
            </ul>

            {/* Budget by section */}
            <h2 className="pb-display mt-12 text-[44px]">The budget</h2>
            <div className="mt-3 grid grid-cols-2 items-start gap-6">
              {SECTIONS.map((section) => {
                const rows = budget.filter((s) => s.section === section)
                const done = rows.filter((s) => s.status === 'ready' || s.status === 'published').length
                return (
                  <section key={section} className="bg-(--pb-off)">
                    <header className="flex items-center justify-between bg-(--pb-black) px-5 pt-3 pb-2 text-white">
                      <span className="pb-display text-[34px]">{section}</span>
                      <span className="pb-display text-[22px] text-white/60">
                        <span className="text-white">{done}</span>/{rows.length} ready
                      </span>
                    </header>
                    <ul className="px-5 py-2">
                      {rows.map((s) => (
                        <li key={s.id} className="flex cursor-pointer items-start gap-3 border-b border-(--pb-line) py-3 last:border-0">
                          <span className="min-w-0 flex-1">
                            <span className="block text-[11.5px] font-bold tracking-[0.12em] text-(--pb-red) uppercase">{s.kicker}</span>
                            <span className="pb-serif mt-0.5 block text-[17px] leading-tight font-semibold">{s.title}</span>
                            <span className="mt-1 block text-[12.5px] text-(--pb-gray)">
                              {s.writer} · {s.words || '—'}/{s.target} words
                            </span>
                          </span>
                          <PbStatus status={s.status} />
                        </li>
                      ))}
                    </ul>
                  </section>
                )
              })}
            </div>
          </div>

          {/* Right */}
          <aside>
            <button className="flex w-full items-center justify-between bg-(--pb-black) px-5 py-4 text-left text-white hover:bg-(--pb-red)">
              <span>
                <span className="pb-display block text-[34px] text-(--pb-red)">Breaking news</span>
                <span className="text-[13px] text-white/70">Publish and push to every phone</span>
              </span>
              <Icon name="bolt" size={30} stroke={2} />
            </button>

            <div className="mt-8 flex items-end justify-between">
              <h2 className="pb-display text-[34px]">Front page now</h2>
              <span className="pb-display cursor-pointer text-[19px] text-(--pb-red)">Edit →</span>
            </div>
            <div className="relative mt-2">
              <Photo name={homepage.lead.image} large className="aspect-[4/3] w-full" sizes="380px" />
              <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/85 via-black/50 to-transparent px-4 pt-14 pb-4 text-white">
                <span className="pb-display bg-(--pb-red) px-1.5 pt-0.5 text-[16px]">Lead</span>
                <div className="pb-serif mt-2 text-[22px] leading-tight font-semibold">{homepage.lead.title}</div>
              </div>
            </div>
            <ol className="mt-2">
              {homepage.slots.map((s, i) => (
                <li key={s.title} className="flex items-baseline gap-3 border-b border-(--pb-line) py-2.5">
                  <span className="pb-display text-[26px] text-(--pb-red)">{i + 2}</span>
                  <span className="pb-serif text-[15.5px] leading-tight font-semibold">{s.title}</span>
                </li>
              ))}
            </ol>

            <div className="mt-8 bg-(--pb-off) p-5">
              <h2 className="pb-display text-[30px]">Inbox</h2>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {[
                  { n: inbox.letters, l: 'Letters' },
                  { n: inbox.opEds, l: 'Op-ed' },
                  { n: inbox.newsletter, l: 'Signups' },
                ].map((x) => (
                  <div key={x.l}>
                    <div className="pb-display text-[48px] text-(--pb-red)">{x.n}</div>
                    <div className="text-[11.5px] font-bold tracking-[0.12em] uppercase">{x.l}</div>
                  </div>
                ))}
              </div>
            </div>

            <h2 className="pb-display mt-8 text-[30px]">Happening now</h2>
            <ul className="mt-2 border-t-4 border-(--pb-black)">
              {activity.map((a) => (
                <li key={a.target + a.when} className="flex gap-3 border-b border-(--pb-line) py-2.5 text-[13.5px] leading-snug">
                  <span className="pb-display flex h-8 w-8 shrink-0 items-center justify-center bg-(--pb-black) pt-0.5 text-[15px] text-white">{a.initials}</span>
                  <span>
                    <span className="font-bold">{a.who}</span> {a.what} <span className="pb-serif italic">{a.target}</span>
                    <span className="text-(--pb-gray)"> · {a.when}</span>
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-6">
              <PbButton variant="outline">All activity</PbButton>
            </div>
          </aside>
        </div>
      </main>
    </div>
  )
}

function PolyMark() {
  return (
    <span className="pointer-events-none absolute -top-10 right-[-30px] text-white/10">
      <svg width="300" height="420" viewBox="0 0 80 113" aria-hidden="true">
        <path
          fill="currentColor"
          d="M44.847 81.842C38.505 81.842 32.918 80.332 28.086 77.312C23.254 74.292 19.4287 70.366 16.61 65.534V112.495H0V1.35903H14.647V15.553C17.667 10.8217 21.593 7.0467 26.425 4.22803C31.257 1.40936 36.6427 0 42.582 0C48.018 0 53.001 1.10736 57.531 3.32202C62.061 5.43603 65.987 8.40569 69.309 12.231C72.631 16.0564 75.198 20.4354 77.01 25.368C78.9227 30.2 79.879 35.334 79.879 40.77C79.879 48.32 78.369 55.2157 75.349 61.457C72.4297 67.6984 68.3023 72.6814 62.967 76.406C57.7323 80.03 51.6923 81.842 44.847 81.842ZM39.411 67.648C42.9343 67.648 46.1053 66.893 48.924 65.383C51.8433 63.873 54.3097 61.8597 56.323 59.343C58.437 56.8264 60.0477 53.9574 61.155 50.736C62.2623 47.5147 62.816 44.1927 62.816 40.77C62.816 37.146 62.212 33.7234 61.004 30.502C59.796 27.2807 58.0343 24.462 55.719 22.046C53.5043 19.63 50.887 17.7174 47.867 16.308C44.9477 14.8987 41.7263 14.194 38.203 14.194C36.089 14.194 33.8743 14.5967 31.559 15.402C29.2437 16.2074 27.0793 17.3147 25.066 18.724C23.0527 20.1334 21.291 21.7944 19.781 23.707C18.271 25.6197 17.214 27.633 16.61 29.747V50.434C18.0193 53.6554 19.8817 56.5747 22.197 59.192C24.5123 61.7087 27.18 63.7724 30.2 65.383C33.22 66.893 36.2903 67.648 39.411 67.648Z"
        />
      </svg>
    </span>
  )
}
