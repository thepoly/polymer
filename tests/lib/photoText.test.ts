import { describe, expect, it } from 'vitest'
import { looksLikeFilename, photoAlt, photoCaption, photoLabel } from '@/lib/photoText'

const captioned = { caption: 'Forward Jane Doe skates past a Yale defender at Houston Field House.' }

describe('photoCaption', () => {
  it("prefers the story's own caption, else the photo's", () => {
    expect(photoCaption(captioned, 'Doe scored twice.')).toBe('Doe scored twice.')
    expect(photoCaption(captioned, '  ')).toBe(captioned.caption)
    expect(photoCaption(captioned)).toBe(captioned.caption)
    expect(photoCaption(null)).toBe('')
    expect(photoCaption(42, 'Use caption')).toBe('Use caption')
  })
})

describe('photoAlt', () => {
  it('is empty where the caption is printed next to the photo', () => {
    expect(photoAlt(captioned, { captionShown: true })).toBe('')
    expect(photoAlt({}, { caption: 'A caption', captionShown: true })).toBe('')
  })

  it('is the caption where no caption is printed', () => {
    expect(photoAlt(captioned)).toBe(captioned.caption)
    expect(photoAlt({}, { caption: 'Gallery caption' })).toBe('Gallery caption')
  })

  it('uses "Describe differently" over the caption, even when the caption is shown', () => {
    const chart = { caption: 'Enrollment has doubled since 2010.', description: 'Bar chart of enrollment by year, 2010 to 2026.' }
    expect(photoAlt(chart)).toBe(chart.description)
    expect(photoAlt(chart, { captionShown: true })).toBe(chart.description)
  })

  it('falls back to the older alt and title, skipping filenames', () => {
    expect(photoAlt({ alt: 'Students march down 15th Street', title: 'IMG 2231' })).toBe('Students march down 15th Street')
    expect(photoAlt({ alt: 'IMG 2231', title: 'IMG 2231', sourceUrl: 'https://old.poly/media/IMG_2231.jpg' }, { fallback: 'Headline' })).toBe('Headline')
    expect(photoAlt({ title: 'protest march 2019', filename: 'protest-march_2019.jpg' })).toBe('')
    expect(photoAlt({ title: 'Union protest' })).toBe('Union protest')
  })

  it('uses the fallback when there are no words at all', () => {
    expect(photoAlt(null, { fallback: 'Meher Randeria' })).toBe('Meher Randeria')
    expect(photoAlt({}, {})).toBe('')
  })
})

describe('looksLikeFilename', () => {
  it('catches camera frame names and the legacy placeholder', () => {
    for (const t of ['IMG_1234', 'DSC 0042', 'AAD_7232', '_DSC1234', '20231105_123456', 'IMG 4410 edit', 'Legacy archive image', '']) {
      expect(looksLikeFilename(t), t).toBe(true)
    }
  })

  it('leaves real words alone', () => {
    for (const t of ['Class of 2026', 'Engineers win 3-2', 'Houston Field House', 'Week 10']) {
      expect(looksLikeFilename(t), t).toBe(false)
    }
  })
})

describe('photoLabel', () => {
  it('names a photo by caption, older alt text, then filename', () => {
    expect(photoLabel({ caption: 'A', filename: 'x.jpg' })).toBe('A')
    expect(photoLabel({ title: 'IMG 1', alt: 'Quad at dusk', filename: 'IMG_1.jpg' })).toBe('Quad at dusk')
    expect(photoLabel({ title: 'IMG 1', filename: 'IMG_1.jpg' })).toBe('IMG_1.jpg')
  })
})
