'use client'

import React, { useState } from 'react'
import { sayingHint, type NewsroomSaying } from '@/lib/newsroomGreeting'

/**
 * The landing page heading: an inspirational saying and the first name. A
 * non-English saying is a button: clicking swaps it for its English meaning,
 * and clicking again swaps back. The server picks the saying, so the server
 * and client render the same thing.
 */
export function Greeting({ saying, name }: { saying: NewsroomSaying; name: string | null }) {
  const [english, setEnglish] = useState(false)
  const suffix = name ? <>, {name}</> : null

  if (!saying.meaning) {
    return (
      <h1 className="nr-today__title">
        {saying.text}
        {suffix}
      </h1>
    )
  }

  const hint = english ? `${saying.language}: ${saying.text} · Click for the original` : sayingHint(saying)
  return (
    <h1 className="nr-today__title">
      <button type="button" className="nr-today__saying" onClick={() => setEnglish((v) => !v)} title={hint ?? undefined} aria-pressed={english}>
        {/* bdi + lang: right-to-left sayings (Arabic) don't reorder the name after them */}
        {english ? <bdi lang="en">{saying.meaning}</bdi> : <bdi lang={saying.lang}>{saying.text}</bdi>}
      </button>
      {suffix}
    </h1>
  )
}
