import type React from 'react'

/**
 * Looks given to words in Newsroom (typeset-cloud, /secure) that Lexical has
 * no word for: colours, highlights, fonts, sizes and spacing. They arrive as
 * CSS on a text node's `style`, or a block's `textStyle`, starting with
 * `--newsroom: 1`. Anything without that mark is ignored, because words pasted
 * into our own editor carry styles from wherever they were copied (black text,
 * Google's fonts) that were never meant to show on the site.
 *
 * Only the properties below are let through, each checked for its shape. The
 * writing end is lib/website.js there; change the two together.
 */
const HEX = /^#[0-9a-f]{6}$/i
const EM = /^(?:[0-5](?:\.\d{1,3})?)em$/
const FONTS = new Set([
  'Arial, Helvetica, sans-serif',
  'Georgia, serif',
  "'Times New Roman', Times, serif",
  "'Courier New', Courier, monospace",
  'Verdana, Geneva, sans-serif',
  "'Trebuchet MS', sans-serif",
])

const ALLOWED: Record<string, { to: string; ok: (value: string) => boolean }> = {
  color: { to: '--nr-ink', ok: (v) => HEX.test(v) },
  '--dark-color': { to: '--nr-ink-dark', ok: (v) => HEX.test(v) },
  'background-color': { to: '--nr-pen', ok: (v) => HEX.test(v) },
  '--dark-background': { to: '--nr-pen-dark', ok: (v) => HEX.test(v) },
  'font-family': { to: 'fontFamily', ok: (v) => FONTS.has(v) },
  'font-size': { to: 'fontSize', ok: (v) => EM.test(v) },
  'line-height': { to: 'lineHeight', ok: (v) => /^[1-3](?:\.\d{1,2})?$/.test(v) },
  'margin-top': { to: 'marginTop', ok: (v) => EM.test(v) },
  'margin-bottom': { to: 'marginBottom', ok: (v) => EM.test(v) },
  opacity: { to: 'opacity', ok: (v) => /^0?\.\d{1,2}$/.test(v) },
}

/** What a Newsroom style comes to, or null if it has none. Colours come as variables for the `nr-ink` and `nr-pen` classes (globals.css), which pick the one for a light or a dark page. */
export function newsroomStyle(css: unknown): { style: React.CSSProperties; className: string } | null {
  if (typeof css !== 'string' || !/^--newsroom:\s*1;/.test(css)) return null
  const style: Record<string, string> = {}
  for (const part of css.split(';')) {
    const colon = part.indexOf(':')
    const rule = ALLOWED[part.slice(0, colon).trim()]
    const value = part.slice(colon + 1).trim()
    if (rule?.ok(value)) style[rule.to] = value
  }
  if (Object.keys(style).length === 0) return null
  const className = [style['--nr-ink'] && 'nr-ink', style['--nr-pen'] && 'nr-pen'].filter(Boolean).join(' ')
  return { style: style as React.CSSProperties, className }
}

/** Alignment, indent and spacing of a paragraph, heading or list item. */
export function blockStyle(node: { format?: unknown; indent?: unknown; textStyle?: unknown; type?: string }, align: React.CSSProperties | undefined): React.CSSProperties | undefined {
  const own = newsroomStyle(node.textStyle)?.style
  // A list's own nesting already sets its items in.
  const indent = node.type !== 'listitem' && typeof node.indent === 'number' && node.indent > 0 ? { paddingInlineStart: `${Math.min(node.indent, 8) * 2}rem` } : undefined
  return own || indent || align ? { ...align, ...indent, ...own } : undefined
}
