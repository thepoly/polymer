import { promises as fs } from 'node:fs'
import path from 'node:path'

/** One page of a print issue, as WebP images rendered from the PDF */
export type PrintPage = {
  number: number
  /** About 700px wide: the homepage viewer */
  src: string
  /** About 1800px wide: the full-screen reader */
  srcLarge: string
  width: number
  height: number
}

export type PrintIssue = {
  /** ISO date the issue came out */
  date: string
  /** Roman numerals as printed on the issue: "CXLIV" */
  volume: string | null
  /** "VII" */
  edition: string | null
  pdfUrl: string
  pages: PrintPage[]
}

/**
 * The current print issue, or null when there isn't one.
 *
 * PROTOTYPE: reads a hand-rendered issue from public/print-prototype/
 * (pages.json, issue.json and the page images; kept out of git). Editors
 * will upload each week's PDF in the CMS instead, with the pages rendered
 * on upload; only this function changes then.
 */
export async function loadCurrentPrintIssue(): Promise<PrintIssue | null> {
  const dir = path.join(process.cwd(), 'public', 'print-prototype')
  try {
    const [pagesRaw, issueRaw] = await Promise.all([
      fs.readFile(path.join(dir, 'pages.json'), 'utf8'),
      fs.readFile(path.join(dir, 'issue.json'), 'utf8'),
    ])
    const pages = JSON.parse(pagesRaw) as { number: number; width: number; height: number }[]
    const issue = JSON.parse(issueRaw) as { date: string; volume?: string; edition?: string }
    if (!Array.isArray(pages) || pages.length === 0) return null
    return {
      date: issue.date,
      volume: issue.volume || null,
      edition: issue.edition || null,
      pdfUrl: '/print-prototype/issue.pdf',
      pages: pages.map((p) => ({
        number: p.number,
        src: `/print-prototype/page-${p.number}-700.webp`,
        srcLarge: `/print-prototype/page-${p.number}-1800.webp`,
        width: p.width,
        height: p.height,
      })),
    }
  } catch {
    return null
  }
}
