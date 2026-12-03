import type { ListViewClientProps, ListViewServerProps } from 'payload'

/** Props only the server gets; Payload's stock list takes everything else. */
const SERVER_ONLY = new Set(['collectionConfig', 'data', 'limit', 'listSearchableFields', 'payload', 'i18n', 'locale', 'params', 'searchParams', 'permissions', 'user'])

/** For a custom list view that falls back to Payload's stock list (in "choose a …" drawers). */
export function clientPropsOf(props: ListViewServerProps): ListViewClientProps {
  return Object.fromEntries(Object.entries(props).filter(([key]) => !SERVER_ONLY.has(key))) as ListViewClientProps
}

/**
 * True when Payload renders the list inside a "choose a …" drawer (picking a
 * photo for a story, an author for a byline). Drawers get route params too,
 * but they always turn bulk delete off, which the list page never does.
 */
export function isInDrawer(props: ListViewServerProps): boolean {
  return (props as { disableBulkDelete?: boolean }).disableBulkDelete === true || !props.params
}
