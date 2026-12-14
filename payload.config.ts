import { postgresAdapter } from '@payloadcms/db-postgres'
import { BlocksFeature, lexicalEditor, UploadFeature } from '@payloadcms/richtext-lexical'
import path from 'path'
import { buildConfig } from 'payload'
import type { Block } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'
import { GraphBlock } from './collections/blocks/GraphBlock.ts'

const PhotoGalleryBlock: Block = {
  slug: 'photo_gallery',
  labels: { singular: 'Photo Gallery', plural: 'Photo Galleries' },
  fields: [
    {
      name: 'images',
      type: 'array',
      required: true,
      minRows: 1,
      fields: [
        { name: 'image', type: 'upload', relationTo: 'media', required: true },
        { name: 'caption', type: 'text' },
        {
          name: 'credit',
          type: 'relationship',
          relationTo: 'users',
          hasMany: true,
          label: 'Photo Credit',
          admin: {
            description: 'Overrides the photographer set on the media record.',
          },
        },
      ],
    },
    {
      name: 'caption',
      type: 'text',
      label: 'Gallery Caption',
      admin: {
        description:
          'Shown under the whole gallery. When set, it replaces the captions on individual photos.',
      },
    },
  ],
}

const CarouselBlock: Block = {
  slug: 'carousel',
  labels: { singular: 'Carousel', plural: 'Carousels' },
  fields: [
    {
      name: 'images',
      type: 'array',
      required: true,
      minRows: 1,
      fields: [
        { name: 'image', type: 'upload', relationTo: 'media', required: true },
        { name: 'caption', type: 'text' },
        {
          name: 'credit',
          type: 'relationship',
          relationTo: 'users',
          hasMany: true,
          label: 'Photo Credit',
          admin: {
            description: 'Overrides the photographer set on the media record.',
          },
        },
      ],
    },
  ],
}

import { Users } from './collections/Users.ts'
import { Media } from './collections/Media.ts'
import Articles from './collections/Articles.ts'
import LiveArticles from './collections/LiveArticles.ts'
import JobTitles from './collections/JobTitles.ts'
import Layout from './collections/Layout.ts'
import OpinionPageLayout from './collections/OpinionPageLayout.ts'
import FeaturesPageLayout from './collections/FeaturesPageLayout.ts'
import SportsPageLayout from './collections/SportsPageLayout.ts'
import Schools from './collections/Schools.ts'
import StaffPageLayout from './collections/StaffPageLayout.ts'
import Submissions from './collections/Submissions.ts'
import EventSubmissions from './collections/EventSubmissions.ts'
import Logos from './collections/Logos.ts'
import Seo from './collections/Seo.ts'
import Theme from './collections/Theme.ts'
import DeviceTokens from './collections/DeviceTokens.ts'
import Redirects from './collections/Redirects.ts'
import LearnSuggestions from './collections/LearnSuggestions.ts'
import { recordRefusal, withAudit } from './lib/audit.ts'
import { withLimits } from './lib/anonymousReads.ts'
import { siteOrigins } from './lib/siteOrigins.ts'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  admin: {
    user: Users.slug,
    suppressHydrationWarning: true,
    importMap: {
      baseDir: path.resolve(dirname),
    },
    meta: {
      titleSuffix: '- Polytechnic',
      icons: [
        {
          rel: 'icon',
          url: '/dynamicPfavicon.svg',
        },
      ],
    },
    components: {
      graphics: {
        Logo: '@/components/Dashboard/Login/Logo#Logo',
        Icon: '@/components/Dashboard/Icon#Icon',
      },
      views: {
        dashboard: {
          Component: '@/components/Dashboard#default',
        },
      },
    },
  },
  // Everything in these lists is in the audit log (lib/audit.ts).
  ...withAudit({
    collections: withLimits([Users, Media, Logos, Articles, LiveArticles, JobTitles, Layout, OpinionPageLayout, FeaturesPageLayout, SportsPageLayout, Schools, StaffPageLayout, Submissions, EventSubmissions, DeviceTokens, Redirects, LearnSuggestions]),
    globals: [Theme, Seo],
  }),
  hooks: { afterError: [recordRefusal] },
  editor: lexicalEditor({
    features: ({ defaultFeatures }) => [
      ...defaultFeatures,
      BlocksFeature({ blocks: [PhotoGalleryBlock, CarouselBlock, GraphBlock] }),
      UploadFeature({
        collections: {
          media: {
            fields: [
              {
                name: 'caption',
                type: 'text',
                label: 'Caption',
              },
              {
                name: 'width',
                type: 'select',
                label: 'Width',
                options: [
                  { label: 'Small', value: '25' },
                  { label: 'Medium', value: '50' },
                  { label: 'Large', value: '75' },
                ],
                admin: { description: 'Leave empty for the full width of the column' },
              },
              {
                name: 'credit',
                type: 'relationship',
                relationTo: 'users',
                label: 'Photo Credit',
                admin: {
                  description: 'Overrides the photographer set on the media record',
                },
              },
            ],
          },
        },
      }),
    ],
  }),
  secret: process.env.PAYLOAD_SECRET || '',
  csrf: siteOrigins(),
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: postgresAdapter({
    push: process.env.NODE_ENV === 'development' && process.env.PAYLOAD_DISABLE_PUSH !== '1',
    // The audit log's table isn't one of Payload's, so a push leaves it alone.
    tablesFilter: ['*', '!audit_events'],
    pool: {
      connectionString: process.env.DATABASE_URL || '',
    },
  }),
  graphQL: {
    disablePlaygroundInProduction: true,
    disableIntrospectionInProduction: true,
  },
  sharp,
  plugins: [],
})
