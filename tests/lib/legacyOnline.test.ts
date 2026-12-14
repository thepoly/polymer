import { describe, expect, it } from 'vitest'
import { legacyOnlinePath } from '../../lib/legacyOnline'

const go = (address: string) => {
  const url = new URL(address, 'https://poly.rpi.edu')
  return legacyOnlinePath(url.pathname, url.searchParams)
}
const base = '/archive/polytechnic-online/'

describe('legacyOnlinePath', () => {
  it('sends an article to its saved page', () => {
    expect(go('/old/article_view.php3?view=137&part=1')).toBe(`${base}article_view.php3%3Fview=137&part=1.html`)
    expect(go('/article_view.php3?part=2&view=5000')).toBe(`${base}article_view.php3%3Fview=5000&part=2.html`)
    expect(go('/old/article_view.php3?view=137')).toBe(`${base}article_view.php3%3Fview=137&part=1.html`)
  })
  it('sends a section of an issue to its saved page', () => {
    expect(go('/old/news.php3?IssueID=12')).toBe(`${base}news.php3%3FIssueID=12.html`)
    expect(go('/old/whats.php3?part=1&IssueID=12')).toBe(`${base}whats.php3%3Fpart=1&IssueID=12.html`)
    expect(go('/old/news.php3')).toBe(`${base}news.php3.html`)
  })
  it('sends files to the files, and everything else there to its front page', () => {
    expect(go('/old/images/f05/check.jpg')).toBe(`${base}images/f05/check.jpg`)
    expect(go('/old/')).toBe(`${base}index.html`)
    expect(go('/old')).toBe(`${base}index.html`)
    expect(go('/old/search.php3?search=hockey')).toBe(`${base}index.html`)
    expect(go('/old/article_view.php3?view=../../etc')).toBe(`${base}index.html`)
  })
  it('leaves the rest of the site alone', () => {
    for (const a of ['/', '/news', '/older', '/news/2000/10/old', '/s/abc']) expect(go(a)).toBeNull()
  })
})
