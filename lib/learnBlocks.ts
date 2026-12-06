import { createHash } from 'node:crypto'

// The handbook's pages are HTML files under content/learn. Inline editing
// works on "blocks": each paragraph, heading, table cell and simple list item,
// numbered in document order. Suggestions are stored against a block's number
// and a hash of its original text, and approved ones are laid over the file's
// text when the page is rendered.

export type LearnBlock = {
  index: number
  // Offsets of the block's inner HTML and of the end of its opening tag.
  innerStart: number
  innerEnd: number
  tagEnd: number
  inner: string
  hash: string
}

export type LearnSuggestionRow = {
  id: number | string
  block: number
  baseHash: string
  html: string
  status: 'pending' | 'approved' | 'rejected'
  authorName?: string | null
  reviewedAt?: string | null
  reviewedByName?: string | null
  createdAt: string
}

// p, h2, h3, td, th anywhere; li only when it holds no nested list or paragraph.
const BLOCK = /<(p|h2|h3|td|th)((?:\s[^>]*)?)>([\s\S]*?)<\/\1>|<li>((?:(?!<li[\s>]|<\/li>|<ul|<ol|<p[\s>])[\s\S])*)<\/li>/g

export function hashBlock(inner: string): string {
  return createHash('sha1').update(inner).digest('hex').slice(0, 12)
}

export function splitBlocks(html: string): LearnBlock[] {
  const blocks: LearnBlock[] = []
  for (const match of html.matchAll(BLOCK)) {
    const isItem = match[1] === undefined
    const attrs = isItem ? '' : match[2]
    const inner = isItem ? match[4] : match[3]
    // Navigation bars, images and empty cells are not text to edit.
    if (/class="[^"]*\bjump\b/.test(attrs) || /<img\b/.test(inner) || inner.trim() === '') continue
    const start = match.index ?? 0
    const tagEnd = start + (isItem ? '<li'.length : `<${match[1]}${attrs}`.length)
    const innerStart = tagEnd + 1
    blocks.push({
      index: blocks.length,
      innerStart,
      innerEnd: innerStart + inner.length,
      tagEnd,
      inner,
      hash: hashBlock(inner),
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

// Which block a suggestion belongs to now: its numbered block if the text
// there is still what it was written against, else the one block with that
// original text (the file was reordered), else none (the text was rewritten).
function locate(blocks: LearnBlock[], suggestion: LearnSuggestionRow): LearnBlock | null {
  const numbered = blocks[suggestion.block]
  if (numbered && numbered.hash === suggestion.baseHash) return numbered
  const same = blocks.filter((block) => block.hash === suggestion.baseHash)
  return same.length === 1 ? same[0] : null
}

export type LearnEdit = {
  // The page's version once this edit was approved. The file's text is version 1.
  version: number
  suggestion: LearnSuggestionRow
  block: LearnBlock
  before: string
  after: string
}

// Approved edits in the order they were approved, each with the text it replaced.
export function approvedTimeline(html: string, suggestions: LearnSuggestionRow[]): LearnEdit[] {
  const blocks = splitBlocks(html)
  const stamp = (row: LearnSuggestionRow) => row.reviewedAt ?? row.createdAt
  const current = new Map<number, string>()
  const edits: LearnEdit[] = []
  const approved = suggestions.filter((row) => row.status === 'approved').sort((a, b) => stamp(a).localeCompare(stamp(b)))
  for (const suggestion of approved) {
    const block = locate(blocks, suggestion)
    if (!block) continue
    edits.push({
      version: edits.length + 2,
      suggestion,
      block,
      before: current.get(block.index) ?? block.inner,
      after: suggestion.html,
    })
    current.set(block.index, suggestion.html)
  }
  return edits
}

function group(html: string, blocks: LearnBlock[], suggestions: LearnSuggestionRow[], version?: number) {
  const approved = new Map<number, string>()
  for (const edit of approvedTimeline(html, suggestions)) {
    if (version === undefined || edit.version <= version) approved.set(edit.block.index, edit.after)
  }
  const pending = new Map<number, LearnSuggestionRow[]>()
  for (const suggestion of suggestions) {
    if (suggestion.status !== 'pending') continue
    const block = locate(blocks, suggestion)
    if (block) pending.set(block.index, [...(pending.get(block.index) ?? []), suggestion])
  }
  return { approved, pending }
}

// The page's text with approved edits applied and nothing else. Pass a
// version to get the page as it stood at that version.
export function applyApproved(html: string, suggestions: LearnSuggestionRow[], version?: number): string {
  const blocks = splitBlocks(html)
  const { approved } = group(html, blocks, suggestions, version)
  let out = ''
  let cursor = 0
  for (const block of blocks) {
    const edit = approved.get(block.index)
    if (edit === undefined) continue
    out += html.slice(cursor, block.innerStart) + edit
    cursor = block.innerEnd
  }
  return out + html.slice(cursor)
}

// The heading a block sits under (or is), for labelling an edit.
export function headingFor(html: string, block: LearnBlock): string {
  const headings = [...html.slice(0, block.innerEnd).matchAll(/<h[23][^>]*>([\s\S]*?)(?:<\/h[23]>|$)/g)]
  const last = headings[headings.length - 1]
  return last ? last[1].replace(/<[^>]+>/g, '').trim() : ''
}

// The page as shown: approved edits applied, every block tagged so the inline
// editor can find it, and pending suggestions set beside the text they replace.
export function renderBlocks(html: string, suggestions: LearnSuggestionRow[], canReview: boolean): string {
  const blocks = splitBlocks(html)
  const { approved, pending } = group(html, blocks, suggestions)
  let out = ''
  let cursor = 0
  for (const block of blocks) {
    const current = approved.get(block.index) ?? block.inner
    const waiting = pending.get(block.index) ?? []
    out += html.slice(cursor, block.tagEnd)
    out += ` data-b="${block.index}" data-h="${block.hash}"${waiting.length > 0 ? ' data-pending' : ''}>`
    if (waiting.length === 0) {
      out += current
    } else {
      out += `<span class="ls-old">${current}</span>`
      for (const suggestion of waiting) {
        const review = canReview
          ? '<button type="button" data-act="approved">Approve</button><button type="button" data-act="rejected">Reject</button>'
          : ''
        out +=
          `<span class="ls" data-s="${escapeHtml(String(suggestion.id))}">` +
          `<span class="ls-new">${suggestion.html}</span>` +
          `<span class="ls-meta"><span class="ls-by">${escapeHtml(suggestion.authorName ?? '')}</span>${review}</span>` +
          '</span>'
      }
    }
    cursor = block.innerEnd
  }
  return out + html.slice(cursor)
}
