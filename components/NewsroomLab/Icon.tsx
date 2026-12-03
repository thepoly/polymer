import React from 'react'

// Small stroke icon set for the lab prototypes (24-unit grid, drawn at any size).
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
  grid: (
    <>
      <rect x="4" y="4" width="7" height="7" rx="1" />
      <rect x="13" y="4" width="7" height="7" rx="1" />
      <rect x="4" y="13" width="7" height="7" rx="1" />
      <rect x="13" y="13" width="7" height="7" rx="1" />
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
  gear: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3.5v2.2M12 18.3v2.2M20.5 12h-2.2M5.7 12H3.5M18 6l-1.6 1.6M7.6 16.4 6 18M18 18l-1.6-1.6M7.6 7.6 6 6" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="6" />
      <path d="m20 20-4.5-4.5" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  upload: <path d="M12 15V4M7.5 8.5 12 4l4.5 4.5M5 15v4a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-4" />,
  bolt: <path d="M13 3 5 13.5h6L10 21l8-10.5h-6z" />,
  back: <path d="M15 5l-7 7 7 7" />,
  down: <path d="m6 9 6 6 6-6" />,
  right: <path d="m9 6 6 6-6 6" />,
  eye: (
    <>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
      <circle cx="12" cy="12" r="2.8" />
    </>
  ),
  more: (
    <>
      <circle cx="5.5" cy="12" r="1.1" />
      <circle cx="12" cy="12" r="1.1" />
      <circle cx="18.5" cy="12" r="1.1" />
    </>
  ),
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  link: <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />,
  bell: <path d="M6 16.5V11a6 6 0 1 1 12 0v5.5l1.5 1.5h-15zM10 20.5a2 2 0 0 0 4 0" />,
  bold: <path d="M7 4.5h6a3.5 3.5 0 0 1 0 7H7zM7 11.5h7a3.8 3.8 0 0 1 0 7.5H7z" />,
  italic: <path d="M14 4.5h5M5 19.5h5M15.5 4.5l-6 15" />,
  heading: <path d="M6 4.5v15M18 4.5v15M6 12h12" />,
  quote: <path d="M5 17.5c0-4 1-7 4.5-9M5 17.5h4v-4H5M14 17.5c0-4 1-7 4.5-9M14 17.5h4v-4h-4" />,
  list: <path d="M9 6.5h11M9 12h11M9 17.5h11M4.5 6.5h.01M4.5 12h.01M4.5 17.5h.01" />,
  history: (
    <>
      <path d="M4 12a8 8 0 1 0 2.5-5.8M4 4.5v4h4" />
      <path d="M12 8v4.5l3 1.8" />
    </>
  ),
  message: <path d="M4.5 5.5h15a1 1 0 0 1 1 1V16a1 1 0 0 1-1 1H10l-4.5 3.5V17h-1a1 1 0 0 1-1-1V6.5a1 1 0 0 1 1-1z" />,
  image: (
    <>
      <rect x="3.5" y="5" width="17" height="14" rx="1.5" />
      <path d="m4 17 5-4.5 3.5 3 3-2.5L20 17" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M3.5 12h17M12 3.5c2.5 2.5 3.5 5.5 3.5 8.5s-1 6-3.5 8.5c-2.5-2.5-3.5-5.5-3.5-8.5s1-6 3.5-8.5z" />
    </>
  ),
  calendar: (
    <>
      <rect x="4" y="5.5" width="16" height="14.5" rx="1.5" />
      <path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8.5" r="3.5" />
      <path d="M5 20c.8-3.6 3.6-5.8 7-5.8s6.2 2.2 7 5.8" />
    </>
  ),
  docs: (
    <>
      <path d="M7 3h7l5 5v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z" />
      <path d="M9 12h7M9 15h7M9 18h4" />
    </>
  ),
  sparkle: <path d="M12 4v4M12 16v4M4 12h4M16 12h4M7 7l1.8 1.8M15.2 15.2 17 17M17 7l-1.8 1.8M8.8 15.2 7 17" />,
}

export type IconName = keyof typeof PATHS

export function Icon({
  name,
  size = 16,
  stroke = 1.6,
  className,
}: {
  name: string
  size?: number
  stroke?: number
  className?: string
}) {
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
      {PATHS[name] ?? null}
    </svg>
  )
}

export function PolyP({ size = 14, className }: { size?: number; className?: string }) {
  return (
    <svg width={(size * 80) / 113} height={size} viewBox="0 0 80 113" aria-hidden="true" className={className}>
      <path
        fill="currentColor"
        d="M44.847 81.842C38.505 81.842 32.918 80.332 28.086 77.312C23.254 74.292 19.4287 70.366 16.61 65.534V112.495H0V1.35903H14.647V15.553C17.667 10.8217 21.593 7.0467 26.425 4.22803C31.257 1.40936 36.6427 0 42.582 0C48.018 0 53.001 1.10736 57.531 3.32202C62.061 5.43603 65.987 8.40569 69.309 12.231C72.631 16.0564 75.198 20.4354 77.01 25.368C78.9227 30.2 79.879 35.334 79.879 40.77C79.879 48.32 78.369 55.2157 75.349 61.457C72.4297 67.6984 68.3023 72.6814 62.967 76.406C57.7323 80.03 51.6923 81.842 44.847 81.842ZM39.411 67.648C42.9343 67.648 46.1053 66.893 48.924 65.383C51.8433 63.873 54.3097 61.8597 56.323 59.343C58.437 56.8264 60.0477 53.9574 61.155 50.736C62.2623 47.5147 62.816 44.1927 62.816 40.77C62.816 37.146 62.212 33.7234 61.004 30.502C59.796 27.2807 58.0343 24.462 55.719 22.046C53.5043 19.63 50.887 17.7174 47.867 16.308C44.9477 14.8987 41.7263 14.194 38.203 14.194C36.089 14.194 33.8743 14.5967 31.559 15.402C29.2437 16.2074 27.0793 17.3147 25.066 18.724C23.0527 20.1334 21.291 21.7944 19.781 23.707C18.271 25.6197 17.214 27.633 16.61 29.747V50.434C18.0193 53.6554 19.8817 56.5747 22.197 59.192C24.5123 61.7087 27.18 63.7724 30.2 65.383C33.22 66.893 36.2903 67.648 39.411 67.648Z"
      />
    </svg>
  )
}
