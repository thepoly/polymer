'use client'

import Image from 'next/image'
import { usePathname } from 'next/navigation'
import React from 'react'

/**
 * Payload's `graphics.Logo`: the top of the login card and the other
 * signed-out pages (forgot / reset password). The masthead wordmark from the
 * site header (public/logo-light.svg), then a "Newsroom" rule; the login page
 * also says what to sign in with. The other pages bring their own heading.
 */
export function Brand() {
  const pathname = usePathname()
  const isLogin = /\/login\/?$/.test(pathname ?? '')

  return (
    <div className="nr-login-brand">
      <Image src="/logo-light.svg" alt="The Polytechnic" width={1337} height={213} priority unoptimized className="nr-login-brand__wordmark" />
      <div className="nr-login-brand__rule">
        <span>Newsroom</span>
      </div>
      {isLogin && <p className="nr-login-brand__sub">Sign in with your Polymer account.</p>}
    </div>
  )
}
