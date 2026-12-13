/**
 * What only an administrator may do to accounts. Senior editors look after
 * everybody else's, but can't make an administrator (themselves included),
 * stop anybody being one, or take an administrator's account over.
 */
type Account = { id?: number | string; roles?: string[] | null; email?: string | null; retired?: boolean | null }

const isAdmin = (account: Account | null | undefined) => Boolean(account?.roles?.includes('admin'))

/** Why this can't be done, or null when it can. `who` is whoever asks. */
export function refusesAccountChange(
  who: Account | null | undefined,
  was: Account | null | undefined,
  to: (Account & { password?: unknown }) | 'delete',
): string | null {
  // Scripts, and the very first account
  if (!who || isAdmin(who)) return null
  if (to === 'delete') return isAdmin(was) ? 'Only administrators can delete an administrator.' : null
  if (to.roles !== undefined && isAdmin(to) !== isAdmin(was)) {
    return isAdmin(to) ? 'Only administrators can make someone an administrator.' : 'Only administrators can stop someone being one.'
  }
  if (!isAdmin(was) || String(who.id) === String(was?.id)) return null
  if (to.password) return 'Only administrators can change an administrator’s password.'
  if (to.email !== undefined && to.email !== was?.email) return 'Only administrators can change an administrator’s email.'
  if (to.retired !== undefined && Boolean(to.retired) !== Boolean(was?.retired)) return 'Only administrators can retire an administrator.'
  return null
}
