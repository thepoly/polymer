/**
 * Who may act with a reader's login. Payload takes any request carrying the
 * cookie unless it's told which sites to believe, and browsers send it from
 * every *.rpi.edu page. Newsroom's server sends the site's own origin.
 */
export function siteOrigins(env: Record<string, string | undefined> = process.env): string[] {
  const site = new URL(env.NEXT_PUBLIC_SITE_URL || 'https://poly.rpi.edu').origin
  if (env.NODE_ENV === 'production') return [...new Set([site, 'https://poly.rpi.edu'])]
  return [...new Set([site, 'https://poly.rpi.edu', 'http://localhost:3000', 'http://127.0.0.1:3000', 'http://localhost:4310', 'http://127.0.0.1:4310'])]
}
