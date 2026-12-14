const OURS = /^(?:::ffff:)?(?:10\.|127\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.)|^::1$/

/** The address a request came from. Each proxy adds to the end, so what's at the front is whatever the visitor claimed. */
export function clientIp(headers: Headers): string | null {
  const hops = (headers.get('x-forwarded-for') ?? '').split(',').map((h) => h.trim()).filter(Boolean)
  for (let i = hops.length - 1; i >= 0; i--) if (!OURS.test(hops[i])) return hops[i]
  return hops[0] ?? null
}
