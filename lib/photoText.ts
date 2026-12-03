/**
 * Captions and alt text for photos, in one place.
 *
 * Editors write one thing, the caption, and it doubles as the alt text:
 * - The caption shown under a photo is the one a story wrote for that use,
 *   else the photo's own (`media.caption`).
 * - Where that caption is printed right under the photo, the image's alt is
 *   empty, so screen readers read the caption once instead of twice.
 * - Anywhere else (cards, galleries without captions, share previews) the
 *   caption is the alt text.
 * - `media.description` ("Describe differently") wins over both, for the
 *   photo whose caption doesn't say what it shows.
 * - Photos from before captions lived on the photo fall back to their older
 *   `alt` / `title`, skipping the filenames the legacy import put there.
 */

export type PhotoTextSource = {
  caption?: string | null
  description?: string | null
  alt?: string | null
  title?: string | null
  filename?: string | null
  sourceUrl?: string | null
}

type Photo = PhotoTextSource | number | string | null | undefined

function clean(v: string | null | undefined): string {
  return typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : ''
}

function asPhoto(p: Photo): PhotoTextSource | null {
  return p && typeof p === 'object' ? p : null
}

/** The caption to print under the photo: this use's own, else the photo's. */
export function photoCaption(photo: Photo, useCaption?: string | null): string {
  return clean(useCaption) || clean(asPhoto(photo)?.caption)
}

function words(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
}

function stem(pathOrUrl: string | null | undefined): string {
  if (!pathOrUrl) return ''
  const base = pathOrUrl.split(/[?#]/)[0].split('/').pop() ?? ''
  return base.replace(/\.[a-z0-9]{2,5}$/i, '')
}

/**
 * True for text that is really a file name: the photo's own filename (as the
 * legacy import wrote it, dashes and underscores turned to spaces) or a camera
 * frame name such as "IMG_1234", "DSC 0042" or "AAD_7232".
 */
export function looksLikeFilename(text: string, photo?: PhotoTextSource | null): boolean {
  const t = words(text)
  if (!t || t === 'legacy archive image') return true
  for (const f of [photo?.filename, photo?.sourceUrl]) {
    const s = words(stem(f))
    if (s && s === t) return true
  }
  return /^[a-z_]{0,6}[\s_-]?\d{3,}([\s_-]\d+)*(\s?(edit|copy|final))?$/i.test(text.trim())
}

/** The older alt text fields, when they hold a real description. */
function legacyText(p: PhotoTextSource): string {
  for (const v of [p.alt, p.title]) {
    const t = clean(v)
    if (t && !looksLikeFilename(t, p)) return t
  }
  return ''
}

export type PhotoAltOptions = {
  /** The caption this use wrote (a gallery entry's, the article's featured-image caption). */
  caption?: string | null
  /** True when the caption from `photoCaption` is printed right next to the photo. */
  captionShown?: boolean
  /** Used when the photo has no words at all (a headshot's person, a story's headline). */
  fallback?: string | null
}

/** The `alt` for an <img> of this photo. */
export function photoAlt(photo: Photo, opts: PhotoAltOptions = {}): string {
  const p = asPhoto(photo)
  const description = clean(p?.description)
  if (description) return description
  const caption = photoCaption(p, opts.caption)
  if (caption) return opts.captionShown ? '' : caption
  return (p && legacyText(p)) || clean(opts.fallback)
}

/** Words to show for a photo in the newsroom (pickers, search): caption, older alt text, else the filename. */
export function photoLabel(photo: Photo): string {
  const p = asPhoto(photo)
  if (!p) return ''
  return clean(p.caption) || clean(p.description) || legacyText(p) || clean(p.filename) || ''
}
