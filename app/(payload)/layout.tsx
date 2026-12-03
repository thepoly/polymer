/* THIS FILE WAS GENERATED AUTOMATICALLY BY PAYLOAD. */
/* DO NOT MODIFY IT BECAUSE IT COULD BE REWRITTEN AT ANY TIME. */
/* (Edited by hand: the newsroom fonts and stylesheets, and LoginHint.) */
import config from '@payload-config'
import '@payloadcms/next/css'
import type { ServerFunctionClient } from 'payload'
import { handleServerFunctions, RootLayout } from '@payloadcms/next/layouts'
import { Geist, Geist_Mono } from 'next/font/google'
import React from 'react'

import { importMap } from './admin/importMap.js'
import { LoginHint } from '@/components/Dashboard/Login/LoginHint'
import './custom.scss'
import '@/components/Newsroom/tokens.css'
import '@/components/Newsroom/payload-theme.css'
import '@/components/Newsroom/newsroom.css'

// Payload renders <html> itself, so the font families are handed to the
// newsroom tokens as CSS variables instead of a className.
const geist = Geist({ subsets: ['latin'], display: 'swap' })
const geistMono = Geist_Mono({ subsets: ['latin'], display: 'swap' })
const fontVars = `:root{--nr-font-sans:${geist.style.fontFamily};--nr-font-mono:${geistMono.style.fontFamily}}`

type Args = {
  children: React.ReactNode
}

const serverFunction: ServerFunctionClient = async function (args) {
  'use server'
  return handleServerFunctions({
    ...args,
    config,
    importMap,
  })
}

const Layout = ({ children }: Args) => (
  <RootLayout config={config} importMap={importMap} serverFunction={serverFunction}>
    <style>{fontVars}</style>
    {children}
    <LoginHint />
  </RootLayout>
)

export default Layout
