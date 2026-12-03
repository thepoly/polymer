import fs from 'node:fs'
import path from 'node:path'
import type { CollectionConfig, Access } from 'payload'
import { User } from '@/payload-types'

const isAdmin: Access = ({ req: { user } }) => {
  if (!user) return false
  const roles = (user as User)?.roles || []
  return roles.includes('admin')
}

const mediaDir = process.env.MEDIA_DIR || '/var/www/polymer-media'

const getThumbFilename = (filename: string) =>
  `${path.parse(filename).name}.thumb.webp`

export const Media: CollectionConfig = {
  slug: 'media',
  admin: {
    components: {
      views: {
        // The newsroom Photos page (contact sheet, filters, where each photo is used)
        list: { Component: '@/components/Newsroom/Photos#Photos' },
      },
    },
  },
  access: {
    read: () => true,
    delete: isAdmin,
  },
  hooks: {
    afterRead: [
      ({ doc }) => {
        if (doc?.filename && typeof doc.filename === 'string') {
          const localPath = path.join(mediaDir, doc.filename)
          const thumbFilename = getThumbFilename(doc.filename)
          const thumbPath = path.join(mediaDir, thumbFilename)

          if (fs.existsSync(thumbPath)) {
            doc.thumbnailURL = `/api/media/file/${thumbFilename}`
          }

          if (fs.existsSync(localPath)) {
            doc.url = `/api/media/file/${doc.filename}`
            return doc
          }
        }

        if (doc?.sourceUrl && typeof doc.sourceUrl === 'string') {
          doc.url = doc.sourceUrl
        }

        return doc
      },
    ],
  },
  fields: [
    {
      // The photo's caption, and its alt text: lib/photoText.ts reads it for
      // screen readers wherever the caption isn't printed next to the photo.
      name: 'caption',
      type: 'textarea',
      admin: {
        rows: 2,
        description:
          'Say what’s in the frame first: who, doing what, where. Shown under the photo unless a story writes its own, and read aloud to readers who can’t see it.',
      },
    },
    {
      name: 'description',
      type: 'text',
      label: 'Describe differently',
      admin: {
        description:
          'Optional. Only when the caption doesn’t say what the picture shows (a chart, an illustration). Read aloud instead of the caption.',
      },
    },
    // Older alt text fields. Kept for photos uploaded before captions lived on
    // the photo; lib/photoText.ts falls back to them (skipping filenames).
    { name: 'title', type: 'text', admin: { hidden: true } },
    { name: 'alt', type: 'text', admin: { hidden: true } },
    {
      name: 'photographer',
      type: 'relationship',
      relationTo: 'users',
      defaultValue: ({ user }) => user?.id,
      admin: {
        position: 'sidebar',
        description: 'Whoever uploads, unless you change it.',
      },
    },
    {
      name: 'writeInPhotographer',
      type: 'text',
      admin: {
        position: 'sidebar',
        condition: (data) => !data?.photographer,
      },
    },
    {
      name: 'shoot',
      type: 'text',
      admin: {
        position: 'sidebar',
        description: 'The event, e.g. “Army MHOC”. Photos from one shoot are grouped on the Photos page.',
      },
    },
    {
      name: 'takenOn',
      type: 'date',
      label: 'Taken on',
      admin: {
        position: 'sidebar',
        date: { pickerAppearance: 'dayOnly', displayFormat: 'MMM d, yyyy' },
      },
    },
    {
      // Set by the Google Drive import; a frame can't be imported twice.
      name: 'driveFileId',
      type: 'text',
      unique: true,
      admin: { hidden: true, readOnly: true },
    },
    {
      name: 'sourceUrl',
      type: 'text',
      admin: {
        hidden: true,
        readOnly: true,
      },
    },
  ],
  upload: {
    imageSizes: [
      {
        name: 'gallery',
        width: 1200,
        height: undefined,
        formatOptions: { format: 'webp', options: { quality: 80 } },
      },
      {
        name: 'card',
        width: 640,
        height: undefined,
        formatOptions: { format: 'webp', options: { quality: 75 } },
      },
    ],
    resizeOptions: { withoutEnlargement: true },
  },
}

export default Media
