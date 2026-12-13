import type { CollectionAfterChangeHook } from 'payload'
import { revalidatePath } from 'next/cache'

/** A new layout shows on the site at once, not when the page's minute of caching runs out. */
export const refreshPages =
  (...paths: string[]): CollectionAfterChangeHook =>
  ({ doc }) => {
    try {
      for (const path of paths) revalidatePath(path)
    } catch {
      // Scripts change layouts outside a request, where there is nothing cached to forget.
    }
    return doc
  }
