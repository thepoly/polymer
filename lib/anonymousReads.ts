import type { CollectionConfig } from 'payload'

/** The most a stranger gets in one go. Newsroom reads the photo list signed out, 200 at a time. */
export const MOST_ROWS = 200
export const MOST_DEPTH = 2

type ReadArgs = { limit?: number; depth?: number; pagination?: boolean }

export function holdBack<T extends ReadArgs>(args: T): T {
  const limit = args.limit === undefined || (args.limit > 0 && args.limit <= MOST_ROWS) ? args.limit : MOST_ROWS
  return { ...args, limit, pagination: true, depth: Math.min(Math.max(args.depth ?? MOST_DEPTH, 0), MOST_DEPTH) }
}

type Hook = NonNullable<NonNullable<CollectionConfig['hooks']>['beforeOperation']>[number]

const hold: Hook = ({ args, operation, req }) => {
  if (operation !== 'read' || req.user || req.payloadAPI === 'local') return args
  return holdBack(args as ReadArgs) as typeof args
}

/** Nobody signed out can ask for a whole collection at once, or for everything it links to. */
export const withLimits = (collections: CollectionConfig[]): CollectionConfig[] =>
  collections.map((c) => ({ ...c, hooks: { ...c.hooks, beforeOperation: [...(c.hooks?.beforeOperation ?? []), hold] } }))
