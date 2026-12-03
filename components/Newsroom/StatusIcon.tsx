import React from 'react'

/** Draft: dashed ring. Published: filled red check. */
export function StatusIcon({ published }: { published: boolean }) {
  return published ? (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-label="Published" role="img">
      <circle cx="7" cy="7" r="6" fill="var(--nr-red)" />
      <path d="m4.4 7.2 1.8 1.8 3.5-3.6" stroke="white" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ) : (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-label="Draft" role="img">
      <circle cx="7" cy="7" r="5.25" fill="none" stroke="var(--nr-text-3)" strokeWidth="1.5" strokeDasharray="1.6 1.6" />
    </svg>
  )
}
