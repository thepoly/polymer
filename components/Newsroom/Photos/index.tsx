import { DefaultListView } from '@payloadcms/ui'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import type { ListViewServerProps } from 'payload'
import React from 'react'
import { getPhotoLibrary } from '@/lib/photoLibrary'
import { parsePhotoQuery, PHOTO_VIEW_COOKIE } from '@/lib/photos'
import type { User } from '@/payload-types'
import { clientPropsOf, isInDrawer } from '../listViewProps'
import { NEWSROOM } from '../routes'
import { PhotosLibrary } from './PhotosLibrary'

/**
 * The Photos page: the Media collection's list view (`admin.components.views.list`).
 * A contact sheet (or a table) of the library with search, filters for what
 * needs fixing (no credit, no caption, not used), where each photo is used,
 * credits for many photos at once, and Payload's multi-file upload.
 *
 * Payload also renders this component inside "choose a photo" drawers. Those
 * get Payload's own list, unchanged (`isInDrawer`).
 */
export async function Photos(props: ListViewServerProps) {
  const { payload, user, searchParams } = props

  if (isInDrawer(props)) return <DefaultListView {...clientPropsOf(props)} />

  const me = user as User | null
  if (!me) redirect(`${NEWSROOM}/login`)

  const query = parsePhotoQuery(searchParams)
  const view = (await cookies()).get(PHOTO_VIEW_COOKIE)?.value === 'table' ? 'table' : 'grid'
  const library = await getPhotoLibrary(payload, Number(me.id), query)

  return (
    <div className="nr-photos">
      <PhotosLibrary library={library} query={query} initialView={view} meId={Number(me.id)} />
    </div>
  )
}

export default Photos
