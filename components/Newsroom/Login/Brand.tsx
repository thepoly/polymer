'use client'

import Image from 'next/image'
import { usePathname } from 'next/navigation'
import React from 'react'

/**
 * Payload's `graphics.Logo`: the top of the login card and the other
 * signed-out pages (forgot / reset password). The Newsroom wordmark
 * (public/newsroom-logo.svg: the site masthead's lettering with "newsroom" in
 * place of "polytechnic"); the login page also says what to sign in with. The
 * other pages bring their own heading.
 */
export function Brand() {
  const pathname = usePathname()
  const isLogin = /\/login\/?$/.test(pathname ?? '')

  return (
    <div className="nr-login-brand">
      <Image src="/newsroom-logo.svg" alt="The Newsroom" width={1215} height={213} priority unoptimized className="nr-login-brand__wordmark" />
      {isLogin && <p className="nr-login-brand__sub">Sign in with your Polymer account.</p>}
    </div>
  )
}
