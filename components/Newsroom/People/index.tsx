import { DefaultListView } from '@payloadcms/ui'
import { redirect } from 'next/navigation'
import type { ListViewServerProps } from 'payload'
import React from 'react'
import { getPeopleRoster } from '@/lib/peopleRoster'
import type { User } from '@/payload-types'
import { clientPropsOf, isInDrawer } from '../listViewProps'
import { NEWSROOM } from '../routes'
import { PeopleTable } from './PeopleTable'

/**
 * The People page: the Users collection's list view (`admin.components.views.list`).
 * Admins and the editor in chief get the staff roster: role, current titles,
 * what each public profile is missing, bylines, photos and latest edit.
 * Everyone else can read only their own account, so the page sends them there.
 *
 * Payload also renders this component inside "choose a user" drawers. Those
 * get Payload's own list, unchanged (`isInDrawer`).
 */
export async function People(props: ListViewServerProps) {
  const { payload, user, hasCreatePermission, newDocumentURL } = props

  if (isInDrawer(props)) return <DefaultListView {...clientPropsOf(props)} />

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

export default People
