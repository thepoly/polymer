import { createHash, randomBytes } from 'node:crypto'

// The handbook's pages are HTML files under content/learn. Inline editing
// works on "blocks": each paragraph, heading, table cell, simple list item and
// kicker name, numbered in document order. On the Style Guide and Kickers
// pages there are also "items" (an entry, a kicker) that can be added, removed
// and, for kickers, moved.
//
// Every change is a suggestion. Approved ones are replayed over the file's
// text in the order they were approved; each one is the page's next version.

export type LearnKind = 'edit' | 'add' | 'remove' | 'move'
export type ItemKind = 'entry' | 'kicker'

export const itemKind = (page: string): ItemKind | null =>
  page === 'style-guide' ? 'entry' : page === 'style-guide/kickers' ? 'kicker' : null

export type LearnBlock = {
  index: number
  // Offsets of the block's inner HTML and of the end of its opening tag.
  innerStart: number
  innerEnd: number
  tagEnd: number
  inner: string
  hash: string
  tag: string
  // The id of the block's element, or of the list item a kicker name sits in.
  id: string | null
}

export type LearnSuggestionRow = {
  id: number | string
  kind: LearnKind
  // edit: the block's number and a hash of the text it was written against.
  block: number | null
  baseHash: string | null
  // edit: the new text. add: the whole new item.
  html: string | null
  // add: the list a kicker joins. remove, move: the item.
  anchor: string | null
  // move: `before:<kicker id>` or `end:<list id>`.
  target: string | null
  // add, remove, move: the item's name, for the history.
  term: string | null
  status: 'pending' | 'approved' | 'rejected'
  authorName?: string | null
  reviewedAt?: string | null
  reviewedByName?: string | null
  createdAt: string
}

type Loose = Record<string, unknown>
const text = (value: unknown): string | null => (typeof value === 'string' && value !== '' ? value : null)

export function toSuggestionRow(doc: Loose): LearnSuggestionRow {
  const kind = text(doc.kind)
  const status = text(doc.status)
  return {
    id: doc.id as number | string,
    kind: kind === 'add' || kind === 'remove' || kind === 'move' ? kind : 'edit',
    block: typeof doc.block === 'number' ? doc.block : null,
    baseHash: text(doc.baseHash),
    html: text(doc.html),
    anchor: text(doc.anchor),
    target: text(doc.target),
    term: text(doc.term),
    status: status === 'approved' || status === 'rejected' ? status : 'pending',
    authorName: text(doc.authorName),
    reviewedAt: text(doc.reviewedAt),
    reviewedByName: text(doc.reviewedByName),
    createdAt: text(doc.createdAt) ?? new Date().toISOString(),
  }
}

// p, h2, h3, td, th anywhere; li only when it holds no nested list or
// paragraph; and the bold name that opens a list item with a nested list.
const BLOCK =
  /<(p|h2|h3|td|th)((?:\s[^>]*)?)>([\s\S]*?)<\/\1>|<li((?:\s[^>]*)?)>((?:(?!<li[\s>]|<\/li>|<ul|<ol|<p[\s>])[\s\S])*)<\/li>|(?<=<li((?:\s[^>]*)?)>\s?)<strong>([\s\S]*?)<\/strong>(?=\s*<ul)/g

export function hashBlock(inner: string): string {
  return createHash('sha1').update(inner).digest('hex').slice(0, 12)
}

export function splitBlocks(html: string): LearnBlock[] {
  const blocks: LearnBlock[] = []
  for (const match of html.matchAll(BLOCK)) {
    let tag: string
    let attrs: string
    let inner: string
    let owner: string
    if (match[1] !== undefined) {
      tag = match[1]
      attrs = owner = match[2]
      inner = match[3]
    } else if (match[5] !== undefined) {
      tag = 'li'
      attrs = owner = match[4]
      inner = match[5]
    } else {
      tag = 'strong'
      attrs = ''
      owner = match[6]
      inner = match[7]
    }
    // Navigation bars, images and empty cells are not text to edit.
    if (/class="[^"]*\bjump\b/.test(attrs) || /<img\b/.test(inner) || inner.trim() === '') continue
    const start = match.index ?? 0
    const tagEnd = start + `<${tag}${attrs}`.length
    const innerStart = tagEnd + 1
    blocks.push({
      index: blocks.length,
      innerStart,
      innerEnd: innerStart + inner.length,
      tagEnd,
      inner,
      hash: hashBlock(inner),
      tag,
      id: /\sid="([^"]+)"/.exec(owner)?.[1] ?? null,
    })
  }
  return blocks
}

const ALLOWED: Record<string, string> = { i: 'em', em: 'em', b: 'strong', strong: 'strong', code: 'code', a: 'a', br: 'br' }
const SAFE_HREF = /^(https?:\/\/|mailto:|\/|#)/i
export const SUGGESTION_MAX_LENGTH = 6000

function cleanText(text: string): string {
  return text
    .replace(/&nbsp;/g, ' ')
    .replace(/&(?!(?:[a-z]+|#\d+);)/gi, '&amp;')
    .replace(/>/g, '&gt;')
}

// Reduce whatever the browser's editable field produced to plain text with
// emphasis, code and links. Everything else is dropped; text is kept.
export function sanitizeSuggestion(input: string): string {
  let out = ''
  const open: string[] = []
  for (const match of input.slice(0, SUGGESTION_MAX_LENGTH * 2).matchAll(/<(\/?)([a-zA-Z][a-zA-Z0-9]*)([^>]*)>|([^<]+)|</g)) {
    if (match[4] !== undefined) {
      out += cleanText(match[4])
      continue
    }
    if (match[0] === '<') {
      out += '&lt;'
      continue
    }
    const tag = ALLOWED[match[2].toLowerCase()]
    const closing = match[1] === '/'
    if (!tag) {
      if (/^(div|p|li)$/i.test(match[2])) out += ' '
      continue
    }
    if (tag === 'br') {
      if (!closing) out += '<br>'
      continue
    }
    if (closing) {
      if (open.includes(tag)) {
        let last: string | undefined
        do {
          last = open.pop()
          out += `</${last}>`
        } while (last !== tag)
      }
      continue
    }
    if (tag === 'a') {
      const href = /\shref\s*=\s*"([^"]*)"/i.exec(match[3])?.[1] ?? /\shref\s*=\s*'([^']*)'/i.exec(match[3])?.[1] ?? ''
      if (!SAFE_HREF.test(href)) continue
      out += `<a href="${href.replace(/&(?!amp;)/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')}">`
    } else {
      out += `<${tag}>`
    }
    open.push(tag)
  }
  while (open.length > 0) out += `</${open.pop()}>`
  return out.replace(/\s+/g, ' ').trim()
}

function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

const plain = (html: string): string =>
  html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ')
    .trim()

// Which block an edit belongs to now: its numbered block if the text there is
// still what it was written against, else the one block with that text (the
// page was rearranged), else none (the text was rewritten).
function locate(blocks: LearnBlock[], suggestion: LearnSuggestionRow): LearnBlock | null {
  const numbered = suggestion.block === null ? undefined : blocks[suggestion.block]
  if (numbered && numbered.hash === suggestion.baseHash) return numbered
  const same = blocks.filter((block) => block.hash === suggestion.baseHash)
  return same.length === 1 ? same[0] : null
}

// The heading a block sits under (or is), for labelling an edit.
function headingFor(html: string, block: LearnBlock): string {
  const headings = [...html.slice(0, block.innerEnd).matchAll(/<h[23][^>]*>([\s\S]*?)(?:<\/h[23]>|$)/g)]
  const last = headings[headings.length - 1]
  return last ? plain(last[1]) : ''
}

// --- Items: where an entry or a kicker starts and ends ---

const ITEM_ID = /^[A-Za-z0-9][\w-]{0,80}$/

type Range = { start: number; end: number }

// A whole element, by id, minding nesting of the same tag.
function elementRange(html: string, tag: 'li' | 'ul', id: string): Range | null {
  if (!ITEM_ID.test(id)) return null
  const open = new RegExp(`<${tag} id="${id}"[\\s>]`).exec(html)
  if (!open) return null
  const tags = new RegExp(`<(/?)${tag}[\\s>]`, 'g')
  tags.lastIndex = open.index
  let depth = 0
  for (let match = tags.exec(html); match; match = tags.exec(html)) {
    depth += match[1] ? -1 : 1
    if (depth === 0) return { start: open.index, end: match.index + `</${tag}>`.length }
  }
  return null
}

// A style guide entry: its heading and everything up to the next heading.
function entryRange(html: string, id: string): Range | null {
  if (!ITEM_ID.test(id)) return null
  const open = new RegExp(`<h3 id="${id}"[\\s>]`).exec(html)
  if (!open) return null
  const rest = /<h[23][\s>]|<div class="ls-(?:add|rm)"/.exec(html.slice(open.index + 3))
  return { start: open.index, end: rest ? open.index + 3 + rest.index : html.length }
}

function itemRange(html: string, kind: ItemKind, id: string): Range | null {
  const range = kind === 'kicker' ? elementRange(html, 'li', id) : entryRange(html, id)
  if (!range) return null
  // Take the line break after a kicker with it.
  return kind === 'kicker' && html[range.end] === '\n' ? { start: range.start, end: range.end + 1 } : range
}

// Just before a list's closing tag.
function listEnd(html: string, id: string): number | null {
  const range = elementRange(html, 'ul', id)
  return range ? range.end - '</ul>'.length : null
}

const sortKey = (term: string): string => plain(term).toLowerCase().replace(/^[^a-z0-9]+/, '')

// Where a new entry goes: under its letter, in alphabetical order.
function entrySlot(html: string, term: string): number | null {
  const key = sortKey(term)
  const section = /^[a-z]/.test(key) ? key[0] : /^[0-9]/.test(key) ? 'numbers' : null
  if (!section) return null
  const heading = new RegExp(`<h2 id="${section}"[^>]*>[\\s\\S]*?</h2>`).exec(html)
  if (!heading) return null
  const from = heading.index + heading[0].length
  const next = /<h2[\s>]/.exec(html.slice(from))
  const end = next ? from + next.index : html.length
  let slot = end
  for (const match of html.slice(from, end).matchAll(/<h3 id="[^"]+"[^>]*>([\s\S]*?)<\/h3>/g)) {
    if (sortKey(match[1]).localeCompare(key) > 0) {
      slot = from + (match.index ?? 0)
      break
    }
  }
  // Stay outside the wrapper of a pending suggestion that starts here.
  const wrapper = /<div class="ls-(?:add|rm)"[^>]*>\s*$/.exec(html.slice(0, slot))
  return wrapper ? wrapper.index : slot
}

function moveSlot(html: string, target: string | null): number | null {
  const match = /^(before|end):(.+)$/.exec(target ?? '')
  if (!match) return null
  return match[1] === 'before' ? (elementRange(html, 'li', match[2])?.start ?? null) : listEnd(html, match[2])
}

const itemId = (html: string | null): string | null => /^<(?:li|h3) id="([^"]+)"/.exec(html ?? '')?.[1] ?? null

// An item's name: an entry's headword, a kicker's bold name.
export function itemTitle(html: string, page: string, id: string): string | null {
  const kind = itemKind(page)
  const range = kind && itemRange(html, kind, id)
  if (!range) return null
  const piece = html.slice(range.start, range.end)
  const name = kind === 'kicker' ? /<strong[^>]*>([\s\S]*?)<\/strong>/.exec(piece) : /<h3[^>]*>([\s\S]*?)<\/h3>/.exec(piece)
  return plain(name?.[1] ?? piece).slice(0, 200)
}

// --- Applying a suggestion to the page's text ---

type Applied = { html: string; label: string; before: string; after: string }

function applyOne(html: string, page: string, suggestion: LearnSuggestionRow): Applied | null {
  const kind = itemKind(page)
  const label = suggestion.term ?? ''

  if (suggestion.kind === 'edit') {
    const block = locate(splitBlocks(html), suggestion)
    if (!block || suggestion.html === null) return null
    return {
      html: html.slice(0, block.innerStart) + suggestion.html + html.slice(block.innerEnd),
      label: headingFor(html, block),
      before: block.inner,
      after: suggestion.html,
    }
  }
  if (!kind) return null

  if (suggestion.kind === 'add') {
    const id = itemId(suggestion.html)
    if (!id || !suggestion.html || html.includes(` id="${id}"`)) return null
    const slot = kind === 'kicker' ? listEnd(html, suggestion.anchor ?? '') : entrySlot(html, label)
    if (slot === null) return null
    return { html: `${html.slice(0, slot)}${suggestion.html}\n${html.slice(slot)}`, label, before: '', after: suggestion.html }
  }

  const range = itemRange(html, kind, suggestion.anchor ?? '')
  if (!range) return null
  const piece = html.slice(range.start, range.end)
  const rest = html.slice(0, range.start) + html.slice(range.end)

  if (suggestion.kind === 'remove') return { html: rest, label, before: piece, after: '' }

  if (kind !== 'kicker') return null
  const slot = moveSlot(rest, suggestion.target)
  // Nothing to do if it would land where it already is.
  if (slot === null || slot === range.start) return null
  return { html: rest.slice(0, slot) + piece + rest.slice(slot), label, before: '', after: '' }
}

export const canApply = (html: string, page: string, suggestion: LearnSuggestionRow): boolean =>
  applyOne(html, page, suggestion) !== null

export type LearnEdit = {
  // The page's version once this was approved. The file's text is version 1.
  version: number
  suggestion: LearnSuggestionRow
  label: string
  before: string
  after: string
}

// The page with approved suggestions applied in the order they were approved.
// Pass a version to get the page as it stood then; `edits` is always the full list.
export function replay(
  html: string,
  page: string,
  suggestions: LearnSuggestionRow[],
  version?: number,
): { html: string; edits: LearnEdit[] } {
  const stamp = (row: LearnSuggestionRow) => row.reviewedAt ?? row.createdAt
  const approved = suggestions.filter((row) => row.status === 'approved').sort((a, b) => stamp(a).localeCompare(stamp(b)))
  const edits: LearnEdit[] = []
  let state = html
  let snapshot = html
  for (const suggestion of approved) {
    const applied = applyOne(state, page, suggestion)
    if (!applied) continue
    state = applied.html
    edits.push({ version: edits.length + 2, suggestion, label: applied.label, before: applied.before, after: applied.after })
    if (version !== undefined && edits.length + 1 <= version) snapshot = state
  }
  return { html: version === undefined ? state : snapshot, edits }
}

// --- A new item, built on the server from what was typed ---

const slugify = (value: string): string =>
  value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)

export function buildItem(
  state: string,
  page: string,
  input: { term: string; html: string; anchor: string },
): { html: string; term: string; anchor: string | null } | string {
  const kind = itemKind(page)
  if (!kind) return 'Nothing can be added to this page.'
  const typed = input.term.replace(/\s+/g, ' ').trim().slice(0, 120)
  if (!typed) return kind === 'kicker' ? 'Give the kicker a name.' : 'Give the entry a name.'

  if (kind === 'kicker') {
    if (listEnd(state, input.anchor) === null) return 'That list has changed. Reload and try again.'
    const term = typed.toUpperCase()
    const note = sanitizeSuggestion(input.html)
    const id = `k-${randomBytes(4).toString('hex')}`
    const nested = note ? `\n<ul>\n<li>${/^<em>/.test(note) ? note : `<em>${note}</em>`}</li>\n</ul>\n` : ''
    return { html: `<li id="${id}"><strong>${escapeHtml(term)}</strong>${nested}</li>`, term, anchor: input.anchor }
  }

  if (entrySlot(state, typed) === null) return 'An entry’s name starts with a letter or a number.'
  const paragraphs = input.html
    .split(/\n\s*\n/)
    .map((paragraph) => sanitizeSuggestion(paragraph))
    .filter(Boolean)
  if (paragraphs.length === 0) return 'Give the entry some text.'
  let id = slugify(typed) || 'entry'
  if (state.includes(` id="${id}"`)) id = `${id}-${randomBytes(2).toString('hex')}`
  return {
    html: `<h3 id="${id}">${escapeHtml(typed)}</h3>\n${paragraphs.map((paragraph) => `<p>${paragraph}</p>`).join('\n')}`,
    term: typed,
    anchor: null,
  }
}

// --- The page as shown ---

function meta(suggestion: LearnSuggestionRow, canReview: boolean): string {
  const review = canReview
    ? '<button type="button" data-act="approved">Approve</button><button type="button" data-act="rejected">Reject</button>'
    : ''
  return `<span class="ls-meta"><span class="ls-by">${escapeHtml(suggestion.authorName ?? '')}</span>${review}</span>`
}

// Mark a list item as a pending addition or removal, with its byline inside.
function markItem(piece: string, className: string, suggestion: LearnSuggestionRow | null, canReview: boolean): string {
  const marked = piece.replace(
    /^<li((?: id="[^"]*")?)/,
    `<li$1 class="${className}"${suggestion ? ` data-s="${escapeHtml(String(suggestion.id))}"` : ''}`,
  )
  if (!suggestion) return marked
  const close = marked.lastIndexOf('</li>')
  return marked.slice(0, close) + meta(suggestion, canReview) + marked.slice(close)
}

const wrapEntry = (piece: string, className: string, suggestion: LearnSuggestionRow, canReview: boolean): string =>
  `<div class="${className}" data-s="${escapeHtml(String(suggestion.id))}">${piece}${meta(suggestion, canReview)}</div>\n`

// Lay one pending add, remove or move over the tagged page.
function markPending(html: string, kind: ItemKind, suggestion: LearnSuggestionRow, canReview: boolean): string {
  if (suggestion.kind === 'add') {
    if (!suggestion.html || !itemId(suggestion.html)) return html
    const slot = kind === 'kicker' ? listEnd(html, suggestion.anchor ?? '') : entrySlot(html, suggestion.term ?? '')
    if (slot === null) return html
    const piece =
      kind === 'kicker'
        ? `${markItem(suggestion.html, 'ls-add', suggestion, canReview)}\n`
        : wrapEntry(`${suggestion.html}\n`, 'ls-add', suggestion, canReview)
    return html.slice(0, slot) + piece + html.slice(slot)
  }

  const range = itemRange(html, kind, suggestion.anchor ?? '')
  if (!range) return html
  const piece = html.slice(range.start, range.end)

  if (suggestion.kind === 'remove') {
    const marked = kind === 'kicker' ? markItem(piece, 'ls-rm', suggestion, canReview) : wrapEntry(piece, 'ls-rm', suggestion, canReview)
    return html.slice(0, range.start) + marked + html.slice(range.end)
  }

  if (kind !== 'kicker') return html
  // Struck where it is, shown again where it would go.
  const struck = html.slice(0, range.start) + markItem(piece, 'ls-rm', null, false) + html.slice(range.end)
  const slot = moveSlot(struck, suggestion.target)
  if (slot === null) return html
  const copy = piece.replace(/ (?:id|data-b|data-h|data-item|data-kind)="[^"]*"| data-pending/g, '')
  return struck.slice(0, slot) + markItem(copy, 'ls-add', suggestion, canReview) + struck.slice(slot)
}

// `state` is the page's current text (see replay). Every block is tagged so
// the inline editor can find it, and pending suggestions are set in place.
export function renderBlocks(state: string, page: string, suggestions: LearnSuggestionRow[], canReview: boolean): string {
  const kind = itemKind(page)
  const blocks = splitBlocks(state)
  const waiting = suggestions.filter((row) => row.status === 'pending').sort((a, b) => a.createdAt.localeCompare(b.createdAt))

  const edits = new Map<number, LearnSuggestionRow[]>()
  for (const suggestion of waiting) {
    if (suggestion.kind !== 'edit' || suggestion.html === null) continue
    const block = locate(blocks, suggestion)
    if (block) edits.set(block.index, [...(edits.get(block.index) ?? []), suggestion])
  }

  let out = ''
  let cursor = 0
  for (const block of blocks) {
    const pending = edits.get(block.index) ?? []
    const isItem =
      block.id !== null && ((kind === 'entry' && block.tag === 'h3') || (kind === 'kicker' && (block.tag === 'li' || block.tag === 'strong')))
    out += state.slice(cursor, block.tagEnd)
    out += ` data-b="${block.index}" data-h="${block.hash}"`
    if (isItem) out += ` data-item="${block.id}" data-kind="${kind}"`
    out += pending.length > 0 ? ' data-pending>' : '>'
    if (pending.length === 0) {
      out += block.inner
    } else {
      out += `<span class="ls-old">${block.inner}</span>`
      for (const suggestion of pending) {
        out +=
          `<span class="ls" data-s="${escapeHtml(String(suggestion.id))}">` +
          `<span class="ls-new">${suggestion.html}</span>${meta(suggestion, canReview)}</span>`
      }
    }
    cursor = block.innerEnd
  }
  out += state.slice(cursor)

  if (kind) {
    for (const suggestion of waiting) {
      if (suggestion.kind !== 'edit') out = markPending(out, kind, suggestion, canReview)
    }
  }
  return out
}
