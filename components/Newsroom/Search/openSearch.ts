'use client'

import { useSyncExternalStore } from 'react'

/** Opens the search palette (SearchPalette, mounted by the sidebar on every newsroom page). */
export const OPEN_SEARCH_EVENT = 'nr:open-search'

export function openSearch() {
  window.dispatchEvent(new Event(OPEN_SEARCH_EVENT))
}

const subscribeNever = () => () => {}

/** "⌘K" on Apple devices, "Ctrl K" elsewhere (and during server render). */
export function useSearchKeyHint(): string {
  return useSyncExternalStore(
    subscribeNever,
    () => (/Mac|iPhone|iPad/i.test(navigator.platform || navigator.userAgent) ? '⌘K' : 'Ctrl K'),
    () => 'Ctrl K',
  )
}
