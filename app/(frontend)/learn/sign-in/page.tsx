import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import SignInForm from '@/components/learn/SignInForm'
import { getLearnUser } from '@/lib/learnData'

export const metadata: Metadata = { title: 'Sign in', robots: { index: false } }

type Props = { searchParams: Promise<{ next?: string }> }

export default async function LearnSignIn({ searchParams }: Props) {
  const { next } = await searchParams
  // Only ever send people back into the handbook.
  const target = typeof next === 'string' && /^\/learn(\/[a-z0-9/-]*)?$/.test(next) ? next : '/learn'

  if (await getLearnUser()) redirect(target)

  return (
    <main className="learn-col">
      <h1>Sign in</h1>
      <SignInForm next={target} />
    </main>
  )
}
