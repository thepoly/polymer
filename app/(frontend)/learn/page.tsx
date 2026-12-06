import Link from 'next/link'
import StyleSearch from '@/components/learn/StyleSearch'
import WordStream from '@/components/learn/WordStream'
import { streamLanes } from '@/components/learn/streamLanes'
import { getCloudPool, getLearnHtml, getLearnPage, getStyleEntries, pickCloudEntries } from '@/lib/learn'
import { applyApproved } from '@/lib/learnBlocks'
import { getSuggestions } from '@/lib/learnData'

const groups = [
  {
    title: 'Writing & editing',
    links: [
      { href: '/learn/style-guide', label: 'Style Guide' },
      { href: '/learn/style-guide/kickers', label: 'Kickers' },
      { href: '/learn/style-guide/sports', label: 'Sports Style Guide' },
      { href: '/learn/news-editor-manual', label: 'News Editor Manual' },
    ],
  },
  {
    title: 'Operations',
    links: [
      { href: '/learn/operations/guiding-document', label: 'Guiding Document' },
      { href: '/learn/governance/constitution', label: 'Constitution' },
      { href: '/learn/governance/bylaws', label: 'Bylaws' },
      { href: '/learn/governance/code-of-ethics', label: 'Code of Ethics' },
    ],
  },
  {
    title: 'Brand',
    links: [{ href: '/learn/brand/logos', label: 'Logos' }],
  },
]

export default async function LearnHome() {
  // Search the guide as it reads now, with approved edits applied.
  const guide = getLearnPage('style-guide')
  const entries = guide
    ? getStyleEntries(applyApproved(getLearnHtml(guide), await getSuggestions(guide.path)))
    : getStyleEntries()
  const pool = getCloudPool(entries)

  return (
    <>
    <main className="learn-col learn-home">
      <h1 className="sr-only">How to Poly</h1>
      <p>
        This is our staff handbook. New here? Start with the <Link href="/learn/style-guide">Style Guide</Link> and the{' '}
        <Link href="/learn/governance/code-of-ethics">Code of Ethics</Link>. Or search the style guide:
      </p>
      <StyleSearch entries={entries} />

      {groups.map((group) => (
        <section key={group.title}>
          <h2>{group.title}</h2>
          <ul>
            {group.links.map((link) => (
              <li key={link.href}>
                <Link href={link.href}>{link.label}</Link>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <section>
        <h2>Contact</h2>
        <ul>
          <li>
            Editor in chief, <a href="mailto:eic@poly.rpi.edu">eic@poly.rpi.edu</a>
          </li>
          <li>
            Senior Board, <a href="mailto:poly@rpi.edu">poly@rpi.edu</a>
          </li>
        </ul>
      </section>
    </main>
    <WordStream initial={pickCloudEntries(pool, streamLanes.length)} pool={pool} />
    </>
  )
}
