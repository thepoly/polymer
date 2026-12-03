import { DefaultListView } from '@payloadcms/ui'
import { redirect } from 'next/navigation'
import type { ListViewServerProps } from 'payload'
import React from 'react'
import { parseArticleQuery } from '@/lib/articleDesk'
import { getArticleDesk } from '@/lib/articleDeskData'
import type { User } from '@/payload-types'
import { clientPropsOf, isInDrawer } from '../listViewProps'
import { NEWSROOM } from '../routes'
import { ArticlesList } from './ArticlesList'

/**
 * The Articles page: the Articles collection's list view (`admin.components.views.list`).
 * Counts across the paper (published, drafts, unpublished changes, this
 * semester by section) over a paged list with status, section, "mine" and
 * search filters, each story shown as its latest save.
 *
 * Payload also renders this component inside "choose an article" drawers.
 * Those get Payload's own list, unchanged (`isInDrawer`).
 */
export async function Articles(props: ListViewServerProps) {
  const { payload, user, searchParams, hasCreatePermission, newDocumentURL } = props

  if (isInDrawer(props)) return <DefaultListView {...clientPropsOf(props)} />

  const me = user as User | null
  if (!me) redirect(`${NEWSROOM}/login`)

  const query = parseArticleQuery(searchParams)
  const desk = await getArticleDesk(payload, Number(me.id), query)

  return (
    <div className="nr-articles">
      <ArticlesList desk={desk} query={query} newUrl={hasCreatePermission ? newDocumentURL : null} />
    </div>
  )
}

export default Articles
