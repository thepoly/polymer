import { DefaultListView } from '@payloadcms/ui'
import { redirect } from 'next/navigation'
import type { ListViewClientProps, ListViewServerProps } from 'payload'
import React from 'react'
import { getPeopleRoster } from '@/lib/peopleRoster'
import type { User } from '@/payload-types'
import { NEWSROOM } from '../routes'
import { PeopleTable } from './PeopleTable'

/**
 * The People page: the Users collection's list view (`admin.components.views.list`).
 * Admins and the editor in chief get the staff roster: role, current titles,
 * what each public profile is missing, bylines, photos and latest edit.
 * Everyone else can read only their own account, so the page sends them there.
 *
 * Payload also renders this component inside "choose a user" drawers. Those
 * arrive without route params and get Payload's own list, unchanged.
 */
export async function People(props: ListViewServerProps) {
  const { payload, user, params, hasCreatePermission, newDocumentURL } = props

  if (!params) return <DefaultListView {...clientPropsOf(props)} />

  const me = user as User | null
  if (!me) redirect(`${NEWSROOM}/login`)
  if (!me.roles?.some((r) => r === 'admin' || r === 'eic')) redirect(`${NEWSROOM}/account`)

  const people = await getPeopleRoster(payload, me)

  return (
    <div className="nr-people">
      <PeopleTable people={people} meId={Number(me.id)} newUrl={hasCreatePermission ? newDocumentURL : null} />
    </div>
  )
}

/** Props only the server gets; Payload's stock list takes everything else. */
const SERVER_ONLY = new Set(['collectionConfig', 'data', 'limit', 'listSearchableFields', 'payload', 'i18n', 'locale', 'params', 'searchParams', 'permissions', 'user'])

function clientPropsOf(props: ListViewServerProps): ListViewClientProps {
  return Object.fromEntries(Object.entries(props).filter(([key]) => !SERVER_ONLY.has(key))) as ListViewClientProps
}

export default People
