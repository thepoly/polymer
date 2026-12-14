import { withPayload } from "@payloadcms/next/withPayload";
import type { NextConfig } from "next";

const posthogHost = process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://t.poly.rpi.edu";
const archiveUrl = process.env.ARCHIVE_URL || "http://127.0.0.1:8080";
const typesetUrl = process.env.TYPESET_URL || "http://127.0.0.1:3010";

const contentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "frame-ancestors 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join('; ');

const securityHeaders = [
  {
    key: 'Content-Security-Policy',
    value: contentSecurityPolicy,
  },
  {
    key: 'X-Frame-Options',
    value: 'SAMEORIGIN',
  },
  {
    key: 'X-Content-Type-Options',
    value: 'nosniff',
  },
  {
    key: 'Referrer-Policy',
    value: 'strict-origin-when-cross-origin',
  },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=(), interest-cohort=()',
  },
  {
    key: 'Cross-Origin-Opener-Policy',
    value: 'same-origin',
  },
  {
    key: 'Cross-Origin-Resource-Policy',
    value: 'same-site',
  },
];

// Looser header set for Payload admin (mounted at /newsroom, legacy /admin redirects there).
// The admin UI relies on inline styles/scripts and blob workers; we skip CSP entirely there
// but keep the other protective headers.
const adminSecurityHeaders = securityHeaders.filter(
  (h) => h.key !== 'Content-Security-Policy' && h.key !== 'Cross-Origin-Resource-Policy',
);

const nextConfig: NextConfig = {
  poweredByHeader: false,
  serverExternalPackages: [],
  experimental: {
    serverActions: {
      bodySizeLimit: '100mb',
    },
  },
  skipTrailingSlashRedirect: true,
  async redirects() {
    return [
      { source: '/features/submit-event', destination: '/submit?type=event', permanent: false },
      { source: '/archive/polytechnic-online', destination: '/archive/polytechnic-online/index.html', permanent: true },
      {
        source: '/admin/:path*',
        destination: '/newsroom/:path*',
        permanent: false,
      },
      {
        // Saved pages of the previous website (/archive/pipeline/site) ask for
        // their photos here, where that website kept them.
        source: '/media/images/:path*',
        destination: '/archive/pipeline/media/images/:path*',
        permanent: true,
      },
      {
        // Browsers auto-fetch /favicon.ico when no <link rel="icon"> is in
        // the <head>. Polymer ships an SVG favicon, so serve the SVG for
        // legacy ico requests too. Also covers static archive HTML pages
        // (which have no favicon link tag of their own).
        source: '/favicon.ico',
        destination: '/dynamicPfavicon.svg',
        permanent: true,
      },
    ];
  },
  async rewrites() {
    return {
      // The staff handbook is part of typeset-cloud, beside this app on the same
      // machine. Its pages ask /typeset/api for everything, and that asks who's signed in.
      beforeFiles: [
        {
          source: "/learn/:path*",
          destination: `${typesetUrl}/typeset/learn/:path*`,
        },
      ],
      afterFiles: [
        {
          source: "/ingest/static/:path*",
          destination: `${posthogHost}/static/:path*`,
        },
        {
          source: "/ingest/:path*",
          destination: `${posthogHost}/:path*`,
        },
      ],
      // Readers get /archive from nginx before it reaches this app. Only the image
      // resizer asks for it here, and without this it finds nothing.
      fallback: [
        { source: "/archive/:path*", destination: `${archiveUrl}/archive/:path*` },
      ],
    };
  },
  images: {
    // Next 16 only serves listed qualities and snaps every other request
    // (including the default 75) to the closest one, so this is the quality
    // of every optimized image on the site.
    qualities: [90],
    minimumCacheTTL: 86400,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      {
        protocol: 'https',
        hostname: 'picsum.photos',
      },
    ],
  },
  async headers() {
    return [
      // Production builds content-hash every /_next/static filename, so a year
      // of immutable caching is safe. The dev server reuses chunk names as their
      // contents change, so applying it there leaves browsers on stale CSS/JS.
      ...(process.env.NODE_ENV === 'production'
        ? [
            {
              source: '/_next/static/:path*',
              headers: [
                {
                  key: 'Cache-Control',
                  value: 'public, max-age=31536000, immutable',
                },
              ],
            },
          ]
        : []),
      {
        source: '/fonts/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
        ],
      },
      {
        source: '/((?!api|admin|newsroom|_next/static|_next/image).*)\\.(svg|png|jpg|jpeg|webp|avif|ico|ttf|otf|woff|woff2)$',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
        ],
      },
      {
        source: '/_next/image',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=86400, stale-while-revalidate=604800',
          },
        ],
      },
      // Relaxed headers for the Payload admin UI (mounted at /newsroom) and the
      // legacy /admin path (which redirects to /newsroom). CSP is omitted here
      // because the admin UI uses inline scripts/styles and blob workers that
      // would require a long allowlist to function correctly.
      {
        source: '/newsroom/:path*',
        headers: adminSecurityHeaders,
      },
      {
        source: '/admin/:path*',
        headers: adminSecurityHeaders,
      },
      // Strict security headers for everything else. The negative lookahead
      // keeps the admin routes on the relaxed set above.
      {
        source: '/((?!newsroom|admin).*)',
        headers: securityHeaders,
      },
      // Last, so it wins over the rules above: uploaded files that could hold a
      // script open with none of the site's powers.
      {
        source: '/api/(media|logos)/file/(.*)\\.(svg|svgz|xml|xhtml|html|htm)',
        headers: [
          { key: 'Content-Security-Policy', value: "default-src 'none'; style-src 'unsafe-inline'; img-src data:; sandbox" },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
        ],
      },
    ];
  },
};

export default withPayload(nextConfig);
