// TEMP (remove before merging #182): a corner switcher for trying the top's
// layouts on the real homepage. Only rendered by a dev server (see
// app/(frontend)/page.tsx); replaced by the Homepage Layout editor's picker.
import Link from "next/link";
import { HOME_TOP_DEFAULT_LAYOUT, HOME_TOP_LAYOUTS, HOME_TOP_LAYOUT_SPECS, type HomeTopLayout } from "@/lib/homeTop";

export default function TempLayoutPicker({ current }: { current: HomeTopLayout }) {
  return (
    <nav
      aria-label="Top layouts (temporary)"
      className="fixed bottom-4 left-4 z-[150] flex items-center gap-1 rounded-full border border-rule bg-bg-main/95 p-1 font-meta text-[13px] shadow-lg"
    >
      <span className="px-2 text-text-muted">Layout</span>
      {HOME_TOP_LAYOUTS.map((l) => (
        <Link
          key={l}
          href={l === HOME_TOP_DEFAULT_LAYOUT ? "/" : `/?top=${l}`}
          scroll={false}
          title={HOME_TOP_LAYOUT_SPECS[l].use}
          aria-current={l === current ? "page" : undefined}
          className={`rounded-full px-3 py-1.5 font-semibold ${
            l === current ? "bg-accent text-white" : "text-text-main hover:bg-rule"
          }`}
        >
          {HOME_TOP_LAYOUT_SPECS[l].numeral}
        </Link>
      ))}
    </nav>
  );
}
