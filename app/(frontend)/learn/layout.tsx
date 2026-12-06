import type { Metadata, Viewport } from 'next'
import { headers } from 'next/headers'
import Link from 'next/link'
import { LearnAccount, LearnSessionProvider } from '@/components/learn/LearnSession'
import { getLearnUser } from '@/lib/learnData'
import { devSignInAllowed } from '@/lib/learnDev'
import './learn.css'

export const metadata: Metadata = {
  title: {
    default: 'How to Poly',
    template: '%s | How to Poly',
  },
  description: "The staff handbook of The Rensselaer Polytechnic, RPI's student newspaper.",
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#fcfaf5' },
    { media: '(prefers-color-scheme: dark)', color: '#161616' },
  ],
}

export default async function LearnLayout({ children }: { children: React.ReactNode }) {
  const user = await getLearnUser()

  return (
    <LearnSessionProvider user={user} quickSignIn={devSignInAllowed(await headers())}>
      <div className="learn" id="top">
        <header className="learn-header">
          <Link href="/learn" className="learn-logo" aria-label="The Polytechnic: How to Poly" />
          <LearnAccount />
        </header>
        {children}
      </div>
    </LearnSessionProvider>
  )
}
