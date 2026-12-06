import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getLearnHtml, getLearnPage } from '@/lib/learn'
import { replay } from '@/lib/learnBlocks'
import { getSuggestions } from '@/lib/learnData'
import { wordDiff } from '@/lib/learnDiff'

type Props = { params: Promise<{ slug: string[] }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const page = getLearnPage(slug.join('/'))
  return page ? { title: `History of ${page.title}`, robots: { index: false } } : {}
}

const day = (iso: string) =>
  new Date(iso).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'America/New_York' })

const time = (iso: string) =>
  new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/New_York' })

const ACTIONS = { edit: '', add: 'Added', remove: 'Removed', move: 'Moved' }

export default async function LearnHistoryPage({ params }: Props) {
  const { slug } = await params
  const page = getLearnPage(slug.join('/'))
  if (!page) notFound()

  const edits = replay(getLearnHtml(page), page.path, await getSuggestions(page.path)).edits.reverse()
  const latest = edits.length + 1

  return (
    <main className="learn-col">
      <nav className="learn-crumb" aria-label="Breadcrumb">
        <Link href={`/learn/${page.path}`}>{page.title}</Link>
      </nav>
      <h1>History</h1>
      <ol className="learn-timeline">
        {edits.map((edit) => {
          const stamp = edit.suggestion.reviewedAt ?? edit.suggestion.createdAt
          const author = edit.suggestion.authorName || 'Staff'
          const reviewer = edit.suggestion.reviewedByName
          const action = ACTIONS[edit.suggestion.kind]
          const heading = action && edit.label ? `${action}: ${edit.label}` : action || edit.label
          const diff = wordDiff(edit.before, edit.after)
          return (
            <li key={edit.suggestion.id}>
              <div className="learn-timeline-mark">
                <span className="learn-timeline-version">{edit.version}</span>
              </div>
              <div className="learn-timeline-body">
                <p className="learn-timeline-when">
                  <time dateTime={stamp}>{day(stamp)}</time>
                  <span>{time(stamp)}</span>
                  {edit.version === latest ? (
                    <Link href={`/learn/${page.path}`}>Current</Link>
                  ) : (
                    <Link href={`/learn/${page.path}?v=${edit.version}`}>View</Link>
                  )}
                </p>
                {heading && <p className="learn-timeline-where">{heading}</p>}
                {diff && <p className="learn-timeline-diff" dangerouslySetInnerHTML={{ __html: diff }} />}
                <p className="learn-timeline-who">
                  {reviewer && reviewer !== author ? `${author}, approved by ${reviewer}` : author}
                </p>
              </div>
            </li>
          )
        })}
        <li>
          <div className="learn-timeline-mark">
            <span className="learn-timeline-version">1</span>
          </div>
          <div className="learn-timeline-body">
            <p className="learn-timeline-when">
              <span>Original</span>
              {latest === 1 ? (
                <Link href={`/learn/${page.path}`}>Current</Link>
              ) : (
                <Link href={`/learn/${page.path}?v=1`}>View</Link>
              )}
            </p>
          </div>
        </li>
      </ol>
    </main>
  )
}
