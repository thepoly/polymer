'use client'

import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import React, { useEffect, useRef, useState } from 'react'
import { Icon } from '../Icon'

/**
 * Live search for the landing page. Same behavior as the old dashboard's
 * SearchBar: every keystroke updates `?search=` and the server re-renders the
 * results; the box follows the URL (back button) unless it has focus.
 */
export function SearchField() {
  const searchParams = useSearchParams()
  const pathname = usePathname()
  const router = useRouter()
  const currentSearch = searchParams.get('search') || ''
  const [query, setQuery] = useState(currentSearch)
  const focused = useRef(false)

  useEffect(() => {
    if (!focused.current && currentSearch !== query) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setQuery(currentSearch)
    }
  }, [currentSearch, query])

  useEffect(() => {
    const trimmed = query.trim()
    const params = new URLSearchParams(searchParams.toString())
    if (trimmed) params.set('search', trimmed)
    else params.delete('search')
    const next = params.toString()
    if (next !== window.location.search.replace(/^\?/, '')) {
      router.replace(next ? `${pathname}?${next}` : pathname, { scroll: false })
    }
  }, [query, pathname, router, searchParams])

  return (
    <label className="nr-search">
      <Icon name="search" size={15} />
      <input
        type="search"
        placeholder="Search articles, people, photos, layouts"
        value={query}
        onFocus={() => {
          focused.current = true
        }}
        onBlur={() => {
          focused.current = false
        }}
        onChange={(e) => setQuery(e.target.value)}
        className="nr-search__input"
        aria-label="Search the newsroom"
      />
    </label>
  )
}
