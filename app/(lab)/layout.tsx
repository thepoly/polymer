import type { Metadata } from 'next'
import { Geist, Geist_Mono, IBM_Plex_Mono, IBM_Plex_Sans, IBM_Plex_Sans_Condensed } from 'next/font/google'
import { notFound } from 'next/navigation'
import React from 'react'
import './lab.css'

// Dev-only prototypes for the newsroom (admin) revamp. Never served in
// production: every page 404s there.

const geist = Geist({ subsets: ['latin'], variable: '--font-geist' })
const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono' })
const plexSans = IBM_Plex_Sans({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--font-plex-sans' })
const plexMono = IBM_Plex_Mono({ subsets: ['latin'], weight: ['400', '500', '600'], variable: '--font-plex-mono' })
const plexCond = IBM_Plex_Sans_Condensed({ subsets: ['latin'], weight: ['500', '600', '700'], variable: '--font-plex-cond' })

export const metadata: Metadata = {
  title: 'Newsroom lab',
  robots: { index: false, follow: false },
}

export default function LabLayout({ children }: { children: React.ReactNode }) {
  if (process.env.NODE_ENV === 'production') notFound()
  return (
    <html lang="en" className={`${geist.variable} ${geistMono.variable} ${plexSans.variable} ${plexMono.variable} ${plexCond.variable}`}>
      <body>{children}</body>
    </html>
  )
}
