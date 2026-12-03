'use client'

import React from 'react'
import { Icon } from '../Icon'
import { openSearch, useSearchKeyHint } from './openSearch'

/**
 * Opens the search palette. `field`: looks like a search box (the landing
 * page's top right). `nav`: a sidebar row.
 */
export function SearchButton({ variant }: { variant: 'field' | 'nav' }) {
  const hint = useSearchKeyHint()
  if (variant === 'nav') {
    return (
      <button type="button" className="nr-nav__link nr-nav__search" onClick={openSearch}>
        <Icon name="search" size={15} />
        <span className="nr-nav__label">Search</span>
        <kbd className="nr-kbd">{hint}</kbd>
      </button>
    )
  }
  return (
    <button type="button" className="nr-searchbox" onClick={openSearch} aria-label={`Search the newsroom (${hint})`}>
      <Icon name="search" size={15} />
      <span className="nr-searchbox__text">Search or jump to…</span>
      <kbd className="nr-kbd">{hint}</kbd>
    </button>
  )
}
