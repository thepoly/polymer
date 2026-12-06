import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import LearnDoc from '@/components/learn/LearnDoc'
import { getLearnHtml, getLearnPage, getLearnPages } from '@/lib/learn'
import { itemKind, renderBlocks, replay } from '@/lib/learnBlocks'
import { getLearnUser, getSuggestions } from '@/lib/learnData'

type Props = { params: Promise<{ slug: string[] }>; searchParams: Promise<{ v?: string }> }

export function generateStaticParams() {
  return getLearnPages().map((page) => ({ slug: page.path.split('/') }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const page = getLearnPage(slug.join('/'))
  if (!page) return {}
  return { title: page.title, description: page.description }
}

// Section headings as they read now, for the index in the margin.
function headings(html: string): { id: string; text: string }[] {
  return [...html.matchAll(/<h2 id="([^"]+)"[^>]*>([\s\S]*?)<\/h2>/g)].map((match) => ({
    id: match[1],
    text: match[2]
      .replace(/<[^>]+>/g, '')
      .replace(/&amp;/g, '&')
      .trim(),
  }))
}

export default async function LearnDocPage({ params, searchParams }: Props) {
  const { slug } = await params
  const page = getLearnPage(slug.join('/'))
  if (!page) notFound()

  const base = getLearnHtml(page)
  const [suggestions, user, { v }] = await Promise.all([getSuggestions(page.path), getLearnUser(), searchParams])

  // The file's text is version 1; each approved edit makes the next version.
  const current = replay(base, page.path, suggestions)
  const latest = current.edits.length + 1
  const asked = Number(v)
  const viewing = Number.isInteger(asked) && asked >= 1 && asked < latest ? asked : null

  const text = viewing ? replay(base, page.path, suggestions, viewing).html : current.html
  const html = viewing ? text : renderBlocks(text, page.path, suggestions, user?.canReview ?? false)

  const parent = slug.length > 1 ? getLearnPage(slug.slice(0, -1).join('/')) : null
  const isStylebook = page.path === 'style-guide'
  const toc = headings(text)
  const showRail = toc.length >= 4

  return (
    <>
      {showRail && (
        <nav className={`learn-rail${isStylebook ? ' learn-rail-letters' : ''}`} aria-label="On this page">
          <a href="#top" className="is-top">
            Top
          </a>
          {toc.map((heading) => (
            <a key={heading.id} href={`#${heading.id}`} className={heading.text.length <= 3 ? 'is-letter' : undefined}>
              {heading.text}
            </a>
          ))}
        </nav>
      )}
      <main className="learn-col">
        {parent && (
          <nav className="learn-crumb" aria-label="Breadcrumb">
            <Link href={`/learn/${parent.path}`}>{parent.title}</Link>
          </nav>
        )}
        <h1>{page.title}</h1>
        {viewing ? (
          <p className="learn-version">
            <span>
              Version {viewing} of {latest}
            </span>
            <Link href={`/learn/${page.path}`}>Current</Link>
            <Link href={`/learn/history/${page.path}`}>History</Link>
          </p>
        ) : (
          latest > 1 && (
            <p className="learn-version">
              <Link href={`/learn/history/${page.path}`}>Version {latest}</Link>
            </p>
          )
        )}
        <LearnDoc
          html={html}
          page={page.path}
          editable={!viewing}
          items={itemKind(page.path)}
          className={`learn-doc${isStylebook ? ' learn-stylebook' : ''}${showRail ? ' has-rail' : ''}`}
        />
      </main>
    </>
  )
}
