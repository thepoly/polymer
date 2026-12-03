import { describe, expect, it } from 'vitest'
import { NEWSROOM_SAYINGS, newsroomGreeting, sayingHint } from '@/lib/newsroomGreeting'

describe('newsroomGreeting', () => {
  it('picks a saying and keeps the trimmed first name', () => {
    expect(newsroomGreeting('  Riley ', () => 0)).toEqual({ saying: NEWSROOM_SAYINGS[0], name: 'Riley' })
    expect(newsroomGreeting('Anthony', () => 0.9999).saying).toBe(NEWSROOM_SAYINGS[NEWSROOM_SAYINGS.length - 1])
  })

  it('has no name when there is none', () => {
    expect(newsroomGreeting('', () => 0.5).name).toBeNull()
    expect(newsroomGreeting(null).name).toBeNull()
  })

  it('gives every non-English saying an English meaning (no closing period), and only those', () => {
    for (const s of NEWSROOM_SAYINGS) {
      expect(Boolean(s.meaning)).toBe(s.lang !== 'en')
      expect(s.text.trim()).toBe(s.text)
      if (s.meaning) expect(s.meaning).not.toMatch(/[.。]$/)
    }
    const ja = NEWSROOM_SAYINGS.find((s) => s.lang === 'ja')!
    expect(sayingHint(ja)).toBe('Japanese · nana korobi ya oki · Click for English')
    expect(sayingHint(NEWSROOM_SAYINGS.find((s) => s.lang === 'es')!)).toBe('Spanish · Click for English')
    expect(sayingHint(NEWSROOM_SAYINGS[0])).toBeNull()
  })

  it('covers many languages, English included', () => {
    const langs = new Set(NEWSROOM_SAYINGS.map((s) => s.lang))
    expect(langs.has('en')).toBe(true)
    expect(langs.size).toBeGreaterThanOrEqual(15)
  })
})
