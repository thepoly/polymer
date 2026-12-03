import Link from 'next/link'
import React from 'react'
import { DIRECTIONS } from '@/components/NewsroomLab/Chrome'

export default function LabIndex() {
  return (
    <main className="min-h-screen bg-[#f6f6f4] px-12 py-14 text-[#18181a]" style={{ fontFamily: 'var(--font-geist), system-ui, sans-serif' }}>
      <p className="text-[12px] font-medium tracking-[0.12em] text-[#d6001c] uppercase">Newsroom revamp · Lab</p>
      <h1 className="mt-2 text-[34px] font-semibold tracking-[-0.02em]">Four directions for the new newsroom</h1>
      <p className="mt-2 max-w-[640px] text-[15px] leading-relaxed text-[#5d5d63]">
        The same sample content (tonight’s budget and one News story) drawn four ways. Nothing on these pages works yet; they’re
        for picking a look. Use the switcher at the bottom of each page to flip between directions on the same screen.
      </p>
      <Link
        href="/newsroom-lab/system"
        className="mt-6 inline-flex items-center gap-2 rounded-md bg-[#d6001c] px-3.5 py-2 text-[13px] font-medium text-white hover:brightness-95"
      >
        Chosen: B · Quiet instrument. See the design system →
      </Link>
      <div className="mt-10 grid max-w-[1200px] grid-cols-2 gap-5">
        {DIRECTIONS.map((d) => (
          <div key={d.slug} className="rounded-xl border border-[#e2e2df] bg-white p-6">
            <div className="text-[12px] font-medium text-[#94949a]">Direction {d.letter}</div>
            <h2 className="mt-1 text-[22px] font-semibold tracking-[-0.01em]">{d.name}</h2>
            <p className="mt-1.5 text-[14px] text-[#5d5d63]">{d.blurb}</p>
            <div className="mt-5 flex gap-2 text-[13px] font-medium">
              <Link href={`/newsroom-lab/${d.slug}`} className="rounded-md bg-[#18181a] px-3.5 py-2 text-white hover:bg-black">
                Landing page
              </Link>
              <Link href={`/newsroom-lab/${d.slug}/story`} className="rounded-md border border-[#d9d9d6] px-3.5 py-2 hover:bg-[#f0f0ef]">
                Story editor
              </Link>
            </div>
          </div>
        ))}
      </div>
    </main>
  )
}
