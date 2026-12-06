// Matching for the style guide search box. Pure functions, no React.

export type SearchEntry = {
  id: string
  term: string
  text: string
  // Acronyms of capitalised phrases in the entry, e.g. { a: 'acsld', p: 'Archer Center for Student Leadership Development' }
  phrases: { a: string; p: string }[]
}

// What to underline in a result, so the reader can see why it matched.
export type Match =
  | { kind: 'text'; needles: string[] } // the typed words themselves
  | { kind: 'initials'; letters: string } // first letters of the headword's words
  | { kind: 'squash'; length: number } // the headword with its spaces removed
  | { kind: 'phrase'; phrase: string; letters: string } // first letters of a name inside the entry
  | { kind: 'none' }

export type Range = [start: number, end: number]

export type SearchHit = { entry: SearchEntry; score: number; match: Match }

type Indexed = {
  entry: SearchEntry
  term: string
  words: string[]
  squashed: string
  initials: string[]
  text: string
}

const SMALL_WORDS = new Set(['of', 'the', 'and', 'for', 'in', 'at', 'on', 'to', 'a', 'an'])

export function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

export function buildIndex(entries: SearchEntry[]): Indexed[] {
  return entries.map((entry) => {
    const term = normalize(entry.term)
    const words = term.split(' ').filter(Boolean)
    const initials = new Set<string>()
    if (words.length > 1) {
      initials.add(words.map((word) => word[0]).join(''))
      const major = words.filter((word) => !SMALL_WORDS.has(word))
      if (major.length > 1) initials.add(major.map((word) => word[0]).join(''))
    }
    // Leading space so a search can be anchored to the start of a word.
    return { entry, term, words, squashed: words.join(''), initials: [...initials], text: ` ${normalize(entry.text)}` }
  })
}

// Edit distance, giving up once it passes `limit`.
function distance(a: string, b: string, limit: number): number {
  if (Math.abs(a.length - b.length) > limit) return limit + 1
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index)
  for (let i = 1; i <= a.length; i += 1) {
    const current = [i]
    let best = i
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      const value = Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + cost)
      current.push(value)
      if (value < best) best = value
    }
    if (best > limit) return limit + 1
    previous = current
  }
  return previous[b.length]
}

function typoLimit(length: number): number {
  if (length < 4) return 0
  return length < 8 ? 1 : 2
}

function score(item: Indexed, query: string, tokens: string[], squashedQuery: string): { score: number; match: Match } | null {
  const { term, words, squashed, initials, text, entry } = item
  const typed: Match = { kind: 'text', needles: [query] }

  if (term === query) return { score: 0, match: typed }
  if (term.startsWith(query)) return { score: 1, match: typed }
  if (words.some((word) => word.startsWith(query))) return { score: 2, match: typed }
  // "hackrpi" finds "Hack RPI"; "e sports" finds "eSports".
  if (squashedQuery.length > 2 && squashed.startsWith(squashedQuery)) {
    return { score: 2.2, match: { kind: 'squash', length: squashedQuery.length } }
  }
  // Every typed word starts a word of the headword, in any order: "marshal grand".
  if (tokens.length > 1 && tokens.every((token) => words.some((word) => word.startsWith(token)))) {
    return { score: 2.5, match: { kind: 'text', needles: tokens } }
  }
  // Initials of the headword: "gm" finds "Grand Marshal".
  if (squashedQuery.length > 1 && initials.includes(squashedQuery)) {
    return { score: 3, match: { kind: 'initials', letters: squashedQuery } }
  }
  if (squashedQuery.length > 2 && initials.some((value) => value.startsWith(squashedQuery))) {
    return { score: 3.5, match: { kind: 'initials', letters: squashedQuery } }
  }
  if (term.includes(query)) return { score: 4, match: typed }
  // Initials of a name spelled out inside the entry: "acsld" finds the Archer Center.
  if (squashedQuery.length > 1) {
    const phrase = entry.phrases.find((candidate) => candidate.a === squashedQuery)
    if (phrase) return { score: 5, match: { kind: 'phrase', phrase: phrase.p, letters: squashedQuery } }
  }
  if (query.length > 2 && text.includes(` ${query}`)) return { score: 6, match: typed }
  // Every typed word appears somewhere in the entry.
  if (tokens.length > 1 && tokens.every((token) => token.length > 1 && (term.includes(token) || text.includes(` ${token}`)))) {
    return { score: 7, match: { kind: 'text', needles: tokens } }
  }
  // Near misses: "advisar" finds "advisor".
  if (tokens.length === 1) {
    const limit = typoLimit(query.length)
    if (limit > 0) {
      let best = { off: distance(query, term, limit), word: term }
      for (const word of words) {
        const off = distance(query, word, limit)
        if (off < best.off) best = { off, word }
      }
      if (best.off <= limit) return { score: 8 + best.off, match: { kind: 'text', needles: [best.word] } }
    }
  }
  return null
}

export function search(index: Indexed[], rawQuery: string): SearchHit[] {
  const query = normalize(rawQuery)
  if (!query) return []
  const tokens = query.split(' ')
  const squashedQuery = tokens.join('')

  const hits: SearchHit[] = []
  for (const item of index) {
    const result = score(item, query, tokens, squashedQuery)
    if (result) hits.push({ entry: item.entry, score: result.score, match: result.match })
  }
  return hits.sort((a, b) => a.score - b.score || a.entry.term.length - b.entry.term.length || a.entry.term.localeCompare(b.entry.term))
}

const WORD = /[A-Za-z0-9][A-Za-z0-9’']*/g

// First letters of successive words that spell out `letters`, from `from` on.
function initialRanges(text: string, letters: string, from = 0, to = text.length): Range[] {
  const ranges: Range[] = []
  let next = 0
  for (const word of text.slice(from, to).matchAll(WORD)) {
    if (next === letters.length) break
    if (word[0][0].toLowerCase() === letters[next]) {
      const at = from + (word.index ?? 0)
      ranges.push([at, at + 1])
      next += 1
    }
  }
  return next === letters.length ? ranges : []
}

function needleRange(text: string, needle: string): Range | null {
  const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '[^A-Za-z0-9]+')
  // Prefer the start of a word; fall back to anywhere.
  const atWord = new RegExp(`(^|[^A-Za-z0-9])(${escaped})`, 'i').exec(text)
  if (atWord) {
    const start = atWord.index + atWord[1].length
    return [start, start + atWord[2].length]
  }
  const anywhere = new RegExp(escaped, 'i').exec(text)
  return anywhere ? [anywhere.index, anywhere.index + anywhere[0].length] : null
}

// The stretches of `text` to underline for a match. For an entry's body text,
// pass its headword: initials and joined-word matches are then only marked
// where the headword itself appears, not on unrelated words.
export function matchRanges(text: string, match: Match, headword?: string): Range[] {
  if (headword !== undefined && (match.kind === 'initials' || match.kind === 'squash')) {
    const at = needleRange(text, headword)
    if (!at) return []
    return match.kind === 'initials' ? initialRanges(text, match.letters, at[0], at[1]) : [at]
  }
  if (match.kind === 'text') {
    const ranges = match.needles
      .map((needle) => needleRange(text, needle))
      .filter((range): range is Range => range !== null)
      .sort((a, b) => a[0] - b[0])
    // Drop overlaps.
    return ranges.filter((range, index) => index === 0 || range[0] >= ranges[index - 1][1])
  }
  if (match.kind === 'initials') return initialRanges(text, match.letters)
  if (match.kind === 'squash') {
    let seen = 0
    let start = -1
    for (let i = 0; i < text.length; i += 1) {
      if (/[A-Za-z0-9]/.test(text[i])) {
        if (start < 0) start = i
        seen += 1
        if (seen === match.length) return [[start, i + 1]]
      }
    }
    return []
  }
  if (match.kind === 'phrase') {
    const at = text.indexOf(match.phrase)
    return at < 0 ? [] : initialRanges(text, match.letters, at, at + match.phrase.length)
  }
  return []
}

// A short stretch of the entry around the first underlined part.
export function excerpt(text: string, ranges: Range[], length = 150): { text: string; ranges: Range[] } {
  const last = ranges.length > 0 ? ranges[ranges.length - 1][1] : 0
  if (last <= length) {
    return { text: text.length > length ? `${text.slice(0, length).trimEnd()}…` : text, ranges }
  }
  const start = Math.max(0, ranges[0][0] - 40)
  const end = Math.min(text.length, start + length)
  const lead = start > 0 ? '…' : ''
  const shifted = ranges
    .filter(([from, to]) => from >= start && to <= end)
    .map(([from, to]): Range => [from - start + lead.length, to - start + lead.length])
  return { text: `${lead}${text.slice(start, end)}${end < text.length ? '…' : ''}`, ranges: shifted }
}
