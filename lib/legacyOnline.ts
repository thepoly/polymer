/**
 * Polytechnic Online (2000-2009) answered at /old/ and, before that, at the top
 * of the site. Its pages are saved in the archive, each under its own address.
 */
const PAGE_RE = /^\/(?:old\/)?([a-z_]+)\.php3$/
const FILE_RE = /^\/old(?:\/(.*))?$/
const BASE = '/archive/polytechnic-online/'
const HOME = `${BASE}index.html`
// saved once for every issue, and once without one
const BY_ISSUE = new Set(['archives', 'blotter', 'contact', 'edop', 'features', 'index', 'news', 'sports', 'thepoly'])

const number = (value: string | null) => (value && /^\d{1,6}$/.test(value) ? Number(value) : null)

/** Where a page or file of Polytechnic Online is kept, or null if this isn't one. */
export function legacyOnlinePath(pathname: string, search: URLSearchParams): string | null {
  const page = pathname.match(PAGE_RE)?.[1]
  if (page) {
    const issue = number(search.get('IssueID'))
    if (page === 'article_view') {
      const view = number(search.get('view'))
      return view ? `${BASE}article_view.php3%3Fview=${view}&part=${number(search.get('part')) ?? 1}.html` : HOME
    }
    if (page === 'whats' && issue) return `${BASE}whats.php3%3Fpart=1&IssueID=${issue}.html`
    if (BY_ISSUE.has(page)) return issue ? `${BASE}${page}.php3%3FIssueID=${issue}.html` : `${BASE}${page}.php3.html`
    return HOME
  }
  const file = pathname.match(FILE_RE)
  if (!file) return null
  return file[1] ? BASE + file[1] : HOME
}
