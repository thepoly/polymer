'use client'

import { createContext, useContext, useMemo } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'

export type SessionUser = { name: string; canReview: boolean }

type Session = {
  user: SessionUser | null
  quickSignIn: boolean
}

const SessionContext = createContext<Session>({
  user: null,
  quickSignIn: false,
})

export const useLearnSession = () => useContext(SessionContext)

export function LearnSessionProvider({
  user,
  quickSignIn = false,
  children,
}: {
  user: SessionUser | null
  quickSignIn?: boolean
  children: React.ReactNode
}) {
  const value = useMemo(() => ({ user, quickSignIn }), [user, quickSignIn])
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}

// Sign in / Sign out, at the right of the header.
export function LearnAccount() {
  const { user, quickSignIn } = useLearnSession()
  const pathname = usePathname() ?? '/learn'
  const router = useRouter()

  if (!user) {
    if (quickSignIn) {
      // Local development: no password, straight in.
      const unlock = async () => {
        const response = await fetch('/api/learn/dev-sign-in', { method: 'POST', credentials: 'same-origin' })
        if (response.ok) window.location.reload()
      }
      return (
        <nav className="learn-account" aria-label="Account">
          <button type="button" onClick={unlock}>
            Sign in
          </button>
        </nav>
      )
    }
    if (pathname.startsWith('/learn/sign-in')) return null
    return (
      <nav className="learn-account" aria-label="Account">
        <Link href={`/learn/sign-in?next=${encodeURIComponent(pathname)}`}>Sign in</Link>
      </nav>
    )
  }

  const signOut = async () => {
    await fetch('/api/users/logout', { method: 'POST', credentials: 'same-origin' })
    router.refresh()
  }

  return (
    <nav className="learn-account" aria-label="Account">
      <button type="button" onClick={signOut}>
        Sign out
      </button>
    </nav>
  )
}
