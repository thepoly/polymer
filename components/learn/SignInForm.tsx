'use client'

import { useState } from 'react'

export default function SignInForm({ next }: { next: string }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setBusy(true)
    setError('')
    try {
      const response = await fetch('/api/users/login', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: form.get('email'), password: form.get('password') }),
      })
      if (response.ok) {
        // A full load, so every page picks up the new session.
        window.location.assign(next)
        return
      }
      setError(
        response.status === 429 || response.status === 403
          ? 'Too many attempts. Wait ten minutes, then try again.'
          : 'That email and password don’t match. Check both and try again.',
      )
    } catch {
      setError('Couldn’t reach the server. Check your connection and try again.')
    }
    setBusy(false)
  }

  return (
    <form className="learn-form" onSubmit={onSubmit}>
      <label>
        Email
        <input type="email" name="email" autoComplete="username" required autoFocus />
      </label>
      <label>
        Password
        <input type="password" name="password" autoComplete="current-password" required />
      </label>
      {error && <p role="alert">{error}</p>}
      <button type="submit" disabled={busy}>
        Sign in
      </button>
    </form>
  )
}
