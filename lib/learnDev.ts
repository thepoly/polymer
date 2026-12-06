// One-click handbook sign-in for local development.
//
// Every gate has to pass, and the first cannot be passed in production at all:
// `next start` always runs with NODE_ENV=production, so the route answers 404 there.
// The rest keep a dev server that is reachable from another machine, or one pointed
// at a remote database, from handing out sessions.

const LOOPBACK = new Set(['localhost', '127.0.0.1', '[::1]', '::1', '::ffff:127.0.0.1'])

const hostnameOf = (value: string | null | undefined): string => {
  if (!value) return ''
  try {
    return new URL(value.includes('://') ? value : `http://${value}`).hostname
  } catch {
    return ''
  }
}

export function devSignInAllowed(headers: Headers): boolean {
  if (process.env.NODE_ENV !== 'development') return false
  // Only ever against a database on this machine.
  if (!LOOPBACK.has(hostnameOf(process.env.DATABASE_URL))) return false
  // Addressed as localhost: rules out LAN addresses, tunnels and DNS rebinding.
  if (!LOOPBACK.has(hostnameOf(headers.get('host')))) return false
  if (headers.get('x-forwarded-host') && !LOOPBACK.has(hostnameOf(headers.get('x-forwarded-host')))) return false
  // Next fills this in from the socket when no proxy has.
  const forwardedFor = headers.get('x-forwarded-for')
  if (forwardedFor && !forwardedFor.split(',').every((address) => LOOPBACK.has(address.trim()))) return false
  return true
}

// The request must also come from a page on this same local origin, not another site.
export function devSignInSameOrigin(headers: Headers): boolean {
  const origin = headers.get('origin')
  if (!origin) return false
  try {
    return new URL(origin).host === headers.get('host')
  } catch {
    return false
  }
}
