import fs from 'node:fs'
import path from 'node:path'

// Static content for /learn ("How to Poly"), stored as HTML under
// content/learn with index.json listing each page and its headings.

export type LearnHeading = { id: string; text: string }

export type LearnPage = {
  path: string
  title: string
  description: string
  toc: LearnHeading[]
}

const CONTENT_DIR = path.join(process.cwd(), 'content', 'learn')

export function getLearnPages(): LearnPage[] {
  return JSON.parse(fs.readFileSync(path.join(CONTENT_DIR, 'index.json'), 'utf8')) as LearnPage[]
}

export function getLearnPage(pagePath: string): LearnPage | null {
  return getLearnPages().find((page) => page.path === pagePath) ?? null
}

export function getLearnHtml(page: LearnPage): string {
  // page.path comes from index.json, never from the request.
  return fs.readFileSync(path.join(CONTENT_DIR, `${page.path}.html`), 'utf8')
}

export type StyleEntry = {
  id: string
  term: string
  text: string
  phrases: { a: string; p: string }[]
}

const ENTITIES: Record<string, string> = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'" }

function toText(html: string): string {
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&(?:amp|lt|gt|quot|#39);/g, (entity) => ENTITIES[entity])
    .replace(/\s+/g, ' ')
    .trim()
}

const SEARCH_TEXT_LIMIT = 360
const PHRASE_LINKS = new Set(['of', 'the', 'and', 'for', 'in', 'at', 'on', 'to', '&'])
const CAPITALISED = /^[A-Z][A-Za-z’']*$/

// Names spelled out in an entry ("Archer Center for Student Leadership
// Development") with their initials ("acsld"), so the search can find an
// entry by an acronym that is never written in it.
function findPhrases(text: string): { a: string; p: string }[] {
  const found = new Map<string, string>()
  const words = text.split(/\s+/)
  let run: string[] = []

  const flush = () => {
    while (run.length > 0 && PHRASE_LINKS.has(run[run.length - 1])) run.pop()
    const capitals = run.map((word, index) => ({ word, index })).filter(({ word }) => !PHRASE_LINKS.has(word))
    // Every tail of the run, so a sentence's opening word doesn't spoil the acronym.
    for (let from = 0; from + 2 <= capitals.length; from += 1) {
      const tail = capitals.slice(from)
      const acronym = tail.map(({ word }) => word[0]).join('').toLowerCase()
      if (acronym.length <= 8 && !found.has(acronym)) found.set(acronym, run.slice(tail[0].index).join(' '))
    }
    run = []
  }

  for (const raw of words) {
    const word = raw.replace(/^[^A-Za-z&]+|[^A-Za-z’']+$/g, '')
    const endsPhrase = /[.,;:!?)”"]$/.test(raw)
    if (CAPITALISED.test(word) || (run.length > 0 && PHRASE_LINKS.has(word))) {
      run.push(word)
      if (endsPhrase) flush()
    } else {
      flush()
    }
  }
  flush()
  return [...found].map(([a, p]) => ({ a, p }))
}

// One entry per headword (h3) in the main style guide, for the home-page search.
// Pass the guide's HTML to index it with approved edits applied.
export function getStyleEntries(
  html: string = fs.readFileSync(path.join(CONTENT_DIR, 'style-guide.html'), 'utf8'),
): StyleEntry[] {
  const entries: StyleEntry[] = []
  const pattern = /<h3 id="([^"]+)">([\s\S]*?)<\/h3>([\s\S]*?)(?=<h[23]|$)/g
  for (const match of html.matchAll(pattern)) {
    const text = toText(match[3])
    entries.push({
      id: match[1],
      term: toText(match[2]),
      text: text.length > SEARCH_TEXT_LIMIT ? `${text.slice(0, SEARCH_TEXT_LIMIT).trimEnd()}…` : text,
      phrases: findPhrases(text.slice(0, SEARCH_TEXT_LIMIT)),
    })
  }
  return entries
}

export type CloudWord = { id: string; term: string }

// Short single-line headwords suitable for the home-page word stream.
export function getCloudPool(entries: StyleEntry[]): CloudWord[] {
  return entries
    .filter((entry) => /^[A-Za-z][A-Za-z' ]{3,13}$/.test(entry.term))
    .map((entry) => ({ id: entry.id, term: entry.term }))
}

// A random handful from the pool, to fill the stream on first paint.
export function pickCloudEntries(pool: CloudWord[], count: number): CloudWord[] {
  const shuffled = [...pool]
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
  }
  if (shuffled.length === 0) return []
  // Go round again if there are more lanes than words.
  return Array.from({ length: count }, (_, index) => shuffled[index % shuffled.length])
}
