import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  clearGuidedScroll,
  easeInOutCubic,
  guidedScrollDuration,
  isGuidedScrollRequested,
  requestGuidedScroll,
} from '@/lib/guidedScroll'

// Node has no sessionStorage: a plain in-memory one
beforeEach(() => {
  const store = new Map<string, string>()
  vi.stubGlobal('sessionStorage', {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, value),
    removeItem: (key: string) => void store.delete(key),
  })
})
afterEach(() => vi.unstubAllGlobals())

describe('guided scroll requests', () => {
  it('is seen by the page it was meant for', () => {
    requestGuidedScroll('advertise')
    expect(isGuidedScrollRequested('advertise')).toBe(true)
    expect(isGuidedScrollRequested('tips')).toBe(false)
  })

  it('goes stale after ten seconds', () => {
    requestGuidedScroll('advertise')
    expect(isGuidedScrollRequested('advertise', Date.now() + 9_000)).toBe(true)
    expect(isGuidedScrollRequested('advertise', Date.now() + 11_000)).toBe(false)
  })

  it('is gone once cleared', () => {
    requestGuidedScroll('advertise')
    clearGuidedScroll()
    expect(isGuidedScrollRequested('advertise')).toBe(false)
  })

  it('ignores junk in storage', () => {
    sessionStorage.setItem('poly:guided-scroll', '{not json')
    expect(isGuidedScrollRequested('advertise')).toBe(false)
  })
})

describe('guided scroll motion', () => {
  it('eases from 0 to 1 through the middle', () => {
    expect(easeInOutCubic(0)).toBe(0)
    expect(easeInOutCubic(0.5)).toBe(0.5)
    expect(easeInOutCubic(1)).toBe(1)
  })

  it('takes longer for longer trips, between 0.7s and 1.6s', () => {
    expect(guidedScrollDuration(100)).toBe(700)
    expect(guidedScrollDuration(2000)).toBe(1000)
    expect(guidedScrollDuration(-2000)).toBe(1000)
    expect(guidedScrollDuration(10_000)).toBe(1600)
  })
})
