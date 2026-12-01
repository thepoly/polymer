/*
 * Whether a newsletter sign-up's email address is well formed. The form
 * (components/FrontPage/top/NewsletterForm.tsx) checks before it sends,
 * so the reader sees what's wrong at once; /api/newsletter checks again,
 * with this same code, so the two can't disagree.
 *
 * Stricter than the browser's own `type="email"` check, which lets through
 * addresses no mail server delivers to ("name@gmail", "name@.com"), but
 * still a format check only: whether the address exists is up to the email
 * service when the list is imported. Shared, so no server-only imports.
 */

export const MAX_EMAIL_LENGTH = 254

/** Trimmed and lowercased, as stored */
export const normalizeEmail = (value: string) => value.trim().toLowerCase()

const LOCAL_RE = /^[a-z0-9!#$%&'*+/=?^_`{|}~.-]+$/i
const LABEL_RE = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i
const TLD_RE = /^[a-z]{2,}$/i

/**
 * What's wrong with `value` as an email address, in a sentence for the
 * reader, or null when it's fine.
 */
export function emailProblem(value: string): string | null {
  const email = value.trim()
  if (!email) return 'Enter your email address.'
  if (/\s/.test(email)) return 'An email address can’t have spaces in it.'
  const at = email.split('@')
  if (at.length !== 2) return at.length < 2 ? 'Include an @ in your email address.' : 'An email address has only one @.'
  const [local, domain] = at
  if (!local) return 'Add the part before the @.'
  if (!domain) return 'Add the part after the @, like gmail.com.'
  if (email.length > MAX_EMAIL_LENGTH || local.length > 64) return 'That email address is too long.'
  if (!LOCAL_RE.test(local) || local.startsWith('.') || local.endsWith('.') || local.includes('..')) {
    return 'The part before the @ has a character an email address can’t have.'
  }
  const labels = domain.split('.')
  if (labels.length < 2) return `Finish the part after the @, like ${domain}.com.`
  if (!labels.every((l) => LABEL_RE.test(l))) return 'The part after the @ doesn’t look right.'
  if (!TLD_RE.test(labels[labels.length - 1])) return 'The ending after the last dot doesn’t look right.'
  return null
}
