import React from 'react'
import { Photo } from '../Chrome'
import { Icon } from '../Icon'
import { activity, budget, counts, homepage, inbox, me, needsMe, recentPhotos, recentlyPublished, SECTIONS } from '../data'
import { NpMasthead, NpRuleHead, NpStatus } from './Shell'

function WordBar({ words, target }: { words: number; target: number }) {
  const pct = Math.min(100, Math.round((words / target) * 100))
  return (
    <span className="flex items-center gap-2">
      <span className="relative h-[3px] w-8 bg-(--np-paper-2)">
        <span className="absolute inset-y-0 left-0 bg-(--np-ink-2)" style={{ width: `${pct}%` }} />
      </span>
      <span className="text-[11px] text-(--np-ink-3) tabular-nums">
        {words ? `${words}/${target}w` : `${target}w planned`}
      </span>
    </span>
  )
}

export function NewsprintToday() {
  return (
    <div className="np min-h-screen pb-24">
      <NpMasthead />

      <main className="mx-auto grid max-w-[1440px] grid-cols-12 gap-x-10 px-10 pt-8">
        {/* Lead */}
        <section className="col-span-8">
          <p className="np-meta mb-3 text-(--np-red)">Good evening, {me.first}</p>
          <h1 className="np-serif max-w-[760px] text-[46px] leading-[1.02] font-semibold tracking-[-0.015em]">
            Thirteen stories on tonight’s budget. Seven still need an editor before 11.
          </h1>
          <p className="np-serif mt-3 max-w-[680px] text-[19px] leading-snug text-(--np-ink-2) italic">
            Two are ready for the homepage, three photo assignments are still out, and the copy desk has two waiting.
          </p>

          <div className="mt-7 grid grid-cols-4 border-y border-(--np-ink)">
            {[
              { n: counts.total, l: 'On the budget' },
              { n: counts.inEdit, l: 'With editors' },
              { n: counts.ready, l: 'Ready or live' },
              { n: counts.photosMissing, l: 'Waiting on photos' },
            ].map((s, i) => (
              <div key={s.l} className={`px-4 py-3 ${i ? 'border-l border-(--np-rule)' : ''}`}>
                <div className="np-serif text-[34px] leading-none font-semibold tabular-nums">{s.n}</div>
                <div className="np-meta mt-1.5 text-[9.5px] text-(--np-ink-3)">{s.l}</div>
              </div>
            ))}
          </div>

          {/* Budget */}
          <div className="mt-10">
            <NpRuleHead aside="Issue 8 · Wednesday">Tonight’s budget</NpRuleHead>
            <div className="grid grid-cols-4">
              {SECTIONS.map((section, i) => (
                <div key={section} className={`${i ? 'border-l border-(--np-rule) pl-5' : ''} pr-5`}>
                  <h3 className="np-serif mb-3 border-b border-(--np-ink) pb-1 text-[20px] font-semibold">{section}</h3>
                  <ul>
                    {budget
                      .filter((s) => s.section === section)
                      .map((s) => (
                        <li key={s.id} className="group cursor-pointer border-b border-(--np-rule) py-3 last:border-0">
                          <div className="np-meta mb-1 text-[9.5px] text-(--np-red)">{s.kicker}</div>
                          <div className="np-serif text-[16.5px] leading-[1.18] font-medium group-hover:underline group-hover:decoration-1 group-hover:underline-offset-2">
                            {s.title}
                          </div>
                          <div className="mt-1.5 text-[12px] text-(--np-ink-2)">{s.writer}</div>
                          <div className="mt-2 flex items-center justify-between gap-3">
                            <NpStatus status={s.status} />
                            <WordBar words={s.words} target={s.target} />
                          </div>
                        </li>
                      ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>

          {/* Waiting on you */}
          <div className="mt-10">
            <NpRuleHead aside={`${needsMe.length} stories`}>Waiting on you</NpRuleHead>
            <ol>
              {needsMe.map((s, i) => (
                <li key={s.id} className="grid cursor-pointer grid-cols-[48px_1fr_160px_120px_90px] items-baseline border-b border-(--np-rule) py-3 hover:bg-(--np-paper-2)/60">
                  <span className="np-serif text-[26px] leading-none text-(--np-ink-3) tabular-nums">{i + 1}</span>
                  <span>
                    <span className="np-meta mr-2 text-[9.5px] text-(--np-red)">{s.section}</span>
                    <span className="np-serif text-[18px]">{s.title}</span>
                  </span>
                  <span className="text-[12.5px] text-(--np-ink-2)">{s.writer}</span>
                  <NpStatus status={s.status} />
                  <span className="text-right text-[12px] text-(--np-ink-3)">{s.updated}</span>
                </li>
              ))}
            </ol>
          </div>

          {/* Recently published */}
          <div className="mt-10">
            <NpRuleHead aside="Last 7 days">Recently published</NpRuleHead>
            <table className="w-full text-left">
              <tbody>
                {recentlyPublished.map((r) => (
                  <tr key={r.title} className="border-b border-(--np-rule)">
                    <td className="np-meta w-24 py-2.5 text-[9.5px] text-(--np-ink-3)">{r.section}</td>
                    <td className="np-serif py-2.5 text-[16px]">{r.title}</td>
                    <td className="py-2.5 text-[12.5px] text-(--np-ink-2)">{r.who}</td>
                    <td className="py-2.5 text-[12px] text-(--np-ink-3)">{r.when}</td>
                    <td className="py-2.5 text-right text-[12.5px] tabular-nums">{r.views} reads</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Right rail */}
        <aside className="col-span-4 border-l border-(--np-ink) pl-8">
          <div className="grid grid-cols-2 gap-2">
            {[
              { icon: 'plus', l: 'New story' },
              { icon: 'upload', l: 'Upload photos' },
              { icon: 'layout', l: 'Edit homepage' },
              { icon: 'bolt', l: 'Breaking alert', red: true },
            ].map((a) => (
              <button
                key={a.l}
                className={`flex items-center gap-2 border px-3 py-2.5 text-left text-[13px] font-semibold ${a.red ? 'border-(--np-red) text-(--np-red)' : 'border-(--np-ink)'} hover:bg-(--np-paper-2)`}
              >
                <Icon name={a.icon} size={15} /> {a.l}
              </button>
            ))}
          </div>

          <div className="mt-8">
            <NpRuleHead aside="Edit →">On the homepage</NpRuleHead>
            <Photo name={homepage.lead.image} large className="aspect-[3/2] w-full" sizes="400px" />
            <div className="np-meta mt-2 text-[9.5px] text-(--np-red)">{homepage.lead.kicker}</div>
            <div className="np-serif mt-1 text-[22px] leading-[1.1] font-semibold">{homepage.lead.title}</div>
            <div className="mt-1 text-[12px] text-(--np-ink-3)">{homepage.lead.since}</div>
            <ul className="mt-3">
              {homepage.slots.map((s, i) => (
                <li key={s.title} className="flex gap-3 border-t border-(--np-rule) py-2">
                  <span className="np-serif w-4 text-[15px] text-(--np-ink-3)">{i + 2}</span>
                  <span className="np-serif flex-1 text-[15px] leading-tight">{s.title}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-8">
            <NpRuleHead aside={`${inbox.letters + inbox.opEds} new`}>Letters &amp; submissions</NpRuleHead>
            <p className="np-serif text-[16px] leading-snug">
              <strong className="font-semibold">{inbox.letters} letters</strong> and <strong className="font-semibold">{inbox.opEds} op-ed</strong> waiting for
              Opinion. Latest: <em>{inbox.latest}</em>
            </p>
          </div>

          <div className="mt-8">
            <NpRuleHead aside="Live">The wire</NpRuleHead>
            <ul>
              {activity.map((a) => (
                <li key={a.target + a.when} className="border-b border-(--np-rule) py-2.5 text-[13px] leading-snug last:border-0">
                  <span className="float-right ml-3 text-[11px] text-(--np-ink-3) tabular-nums">{a.when}</span>
                  <span className="font-semibold">{a.who}</span> <span className="text-(--np-ink-2)">{a.what}</span>{' '}
                  <span className="np-serif text-[14.5px] italic">{a.target}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-8">
            <NpRuleHead aside="All photos →">Contact sheet</NpRuleHead>
            <div className="grid grid-cols-3 gap-1.5 bg-(--np-ink) p-1.5">
              {recentPhotos.map((p) => (
                <Photo key={p} name={p} className="aspect-[3/2]" sizes="140px" />
              ))}
            </div>
            <p className="mt-2 text-[12px] text-(--np-ink-3)">14 new from Sam Carter · Women’s basketball vs Skidmore</p>
          </div>
        </aside>
      </main>
    </div>
  )
}
