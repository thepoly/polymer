import React from 'react'

// Newsroom stroke icons, drawn on a 24-unit grid at any size.
const PATHS: Record<string, React.ReactNode> = {
  home: <path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z" />,
  doc: (
    <>
      <path d="M7 3h7l5 5v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z" />
      <path d="M14 3v5h5M9 13h7M9 17h5" />
    </>
  ),
  live: (
    <>
      <circle cx="12" cy="12" r="2.5" />
      <path d="M7.8 7.8a6 6 0 0 0 0 8.4M16.2 7.8a6 6 0 0 1 0 8.4M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14" />
    </>
  ),
  layout: (
    <>
      <rect x="3.5" y="4" width="17" height="16" rx="1.5" />
      <path d="M3.5 9h17M10 9v11" />
    </>
  ),
  columns: (
    <>
      <rect x="3.5" y="4" width="17" height="16" rx="1.5" />
      <path d="M9.2 4v16M14.8 4v16" />
    </>
  ),
  photo: (
    <>
      <rect x="3.5" y="5" width="17" height="14" rx="1.5" />
      <circle cx="9" cy="10" r="1.6" />
      <path d="m4 17 5-4.5 3.5 3 3-2.5L20 17" />
    </>
  ),
  inbox: <path d="M4 13.5 6.5 5h11l2.5 8.5V19a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM4 13.5h4.5l1 2h5l1-2H20" />,
  people: (
    <>
      <circle cx="9" cy="8.5" r="3" />
      <path d="M3.5 19c.6-3 2.8-4.8 5.5-4.8s4.9 1.8 5.5 4.8M15.5 5.8a3 3 0 0 1 0 5.4M17.5 14.5c1.6.6 2.7 2.2 3 4.5" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8.5" r="3.5" />
      <path d="M5 20c.8-3.6 3.6-5.8 7-5.8s6.2 2.2 7 5.8" />
    </>
  ),
  badge: (
    <>
      <rect x="4" y="6" width="16" height="13" rx="1.5" />
      <path d="M9 6V4.5h6V6M8 11h8M8 14.5h5" />
    </>
  ),
  gear: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3.5v2.2M12 18.3v2.2M20.5 12h-2.2M5.7 12H3.5M18 6l-1.6 1.6M7.6 16.4 6 18M18 18l-1.6-1.6M7.6 7.6 6 6" />
    </>
  ),
  palette: (
    <>
      <path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.3 0 1.8-1 1.3-2.1-.6-1.2.2-2.4 1.5-2.4H17a3.5 3.5 0 0 0 3.5-3.5C20.5 7 16.7 3.5 12 3.5z" />
      <circle cx="8" cy="11" r="1" />
      <circle cx="11" cy="7.5" r="1" />
      <circle cx="15.5" cy="8.5" r="1" />
    </>
  ),
  tag: (
    <>
      <path d="M3.5 12.2V4.5a1 1 0 0 1 1-1h7.7l8.3 8.3a1 1 0 0 1 0 1.4l-7.3 7.3a1 1 0 0 1-1.4 0z" />
      <circle cx="8" cy="8" r="1.3" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M3.5 12h17M12 3.5c2.5 2.5 3.5 5.5 3.5 8.5s-1 6-3.5 8.5c-2.5-2.5-3.5-5.5-3.5-8.5s1-6 3.5-8.5z" />
    </>
  ),
  link: <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />,
  mail: (
    <>
      <rect x="3.5" y="5.5" width="17" height="13" rx="1.5" />
      <path d="m4 7 8 6 8-6" />
    </>
  ),
  phone: (
    <>
      <rect x="7" y="3" width="10" height="18" rx="2" />
      <path d="M11 17.5h2" />
    </>
  ),
  shield: <path d="M12 3.5 19 6v5.5c0 4.3-2.9 7.6-7 9-4.1-1.4-7-4.7-7-9V6z" />,
  calendar: (
    <>
      <rect x="4" y="5.5" width="16" height="14.5" rx="1.5" />
      <path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" />
    </>
  ),
  hand: <path d="M8 12V6.5a1.5 1.5 0 0 1 3 0V11M11 10V5a1.5 1.5 0 0 1 3 0v5M14 10V6.5a1.5 1.5 0 0 1 3 0V14a6 6 0 0 1-6 6h-.5a5 5 0 0 1-4-2l-2.6-3.6a1.5 1.5 0 0 1 2.3-1.9L8 14" />,
  landmark: <path d="M4 9.5 12 4l8 5.5M5.5 10v7M9.5 10v7M14.5 10v7M18.5 10v7M3.5 20h17" />,
  search: (
    <>
      <circle cx="11" cy="11" r="6" />
      <path d="m20 20-4.5-4.5" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  down: <path d="m6 9 6 6 6-6" />,
  right: <path d="m9 6 6 6-6 6" />,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  logout: <path d="M14 4.5h4a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-4M10 16l-4-4 4-4M6 12h10" />,
  bolt: <path d="M13 3 5 13.5h6L10 21l8-10.5h-6z" />,
  grid: <path d="M4 4h6.5v6.5H4zM13.5 4H20v6.5h-6.5zM4 13.5h6.5V20H4zM13.5 13.5H20V20h-6.5z" />,
  list: <path d="M4 6h16M4 12h16M4 18h16" />,
  upload: <path d="M12 15V4M7.5 8.5 12 4l4.5 4.5M5 15v5h14v-5" />,
}

export const ICON_NAMES = Object.keys(PATHS)

export function Icon({ name, size = 16, stroke = 1.6, className }: { name: string; size?: number; stroke?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {PATHS[name] ?? PATHS.doc}
    </svg>
  )
}

export function PolyP({ size = 14 }: { size?: number }) {
  return (
    <svg width={(size * 80) / 113} height={size} viewBox="0 0 80 113" aria-hidden="true">
      <path
        fill="currentColor"
        d="M44.847 81.842C38.505 81.842 32.918 80.332 28.086 77.312C23.254 74.292 19.4287 70.366 16.61 65.534V112.495H0V1.35903H14.647V15.553C17.667 10.8217 21.593 7.0467 26.425 4.22803C31.257 1.40936 36.6427 0 42.582 0C48.018 0 53.001 1.10736 57.531 3.32202C62.061 5.43603 65.987 8.40569 69.309 12.231C72.631 16.0564 75.198 20.4354 77.01 25.368C78.9227 30.2 79.879 35.334 79.879 40.77C79.879 48.32 78.369 55.2157 75.349 61.457C72.4297 67.6984 68.3023 72.6814 62.967 76.406C57.7323 80.03 51.6923 81.842 44.847 81.842ZM39.411 67.648C42.9343 67.648 46.1053 66.893 48.924 65.383C51.8433 63.873 54.3097 61.8597 56.323 59.343C58.437 56.8264 60.0477 53.9574 61.155 50.736C62.2623 47.5147 62.816 44.1927 62.816 40.77C62.816 37.146 62.212 33.7234 61.004 30.502C59.796 27.2807 58.0343 24.462 55.719 22.046C53.5043 19.63 50.887 17.7174 47.867 16.308C44.9477 14.8987 41.7263 14.194 38.203 14.194C36.089 14.194 33.8743 14.5967 31.559 15.402C29.2437 16.2074 27.0793 17.3147 25.066 18.724C23.0527 20.1334 21.291 21.7944 19.781 23.707C18.271 25.6197 17.214 27.633 16.61 29.747V50.434C18.0193 53.6554 19.8817 56.5747 22.197 59.192C24.5123 61.7087 27.18 63.7724 30.2 65.383C33.22 66.893 36.2903 67.648 39.411 67.648Z"
      />
    </svg>
  )
}

/** Which icon each collection or global gets in the sidebar. */
export const ENTITY_ICON: Record<string, string> = {
  articles: 'doc',
  'live-articles': 'live',
  media: 'photo',
  users: 'people',
  'job-titles': 'badge',
  layout: 'layout',
  'opinion-page-layout': 'columns',
  'features-page-layout': 'columns',
  'sports-page-layout': 'columns',
  'news-page-layout': 'columns',
  'staff-page-layout': 'columns',
  'student-gov-updates': 'landmark',
  'student-gov-terms': 'calendar',
  schools: 'shield',
  submissions: 'inbox',
  'event-submissions': 'calendar',
  logos: 'tag',
  'device-tokens': 'phone',
  redirects: 'link',
  'newsletter-signups': 'mail',
  theme: 'palette',
  seo: 'globe',
  'get-involved-page': 'hand',
}
