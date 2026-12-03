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
import NewsPageLayout from './collections/NewsPageLayout.ts'
import StudentGovUpdates from './collections/StudentGovUpdates.ts'
import StudentGovTerms from './collections/StudentGovTerms.ts'
import Schools from './collections/Schools.ts'
import StaffPageLayout from './collections/StaffPageLayout.ts'
import Submissions from './collections/Submissions.ts'
import EventSubmissions from './collections/EventSubmissions.ts'
import Logos from './collections/Logos.ts'
import Seo from './collections/Seo.ts'
import Theme from './collections/Theme.ts'
import GetInvolvedPage from './collections/GetInvolvedPage.ts'
import DeviceTokens from './collections/DeviceTokens.ts'
import Redirects from './collections/Redirects.ts'
import NewsletterSignups from './collections/NewsletterSignups.ts'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  admin: {
    user: Users.slug,
    // One mode only (2026-12-02): the newsroom's Quiet look is light.
    theme: 'light',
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
        Logo: '@/components/Newsroom/Login/Brand#Brand',
        Icon: '@/components/Dashboard/Icon#Icon',
      },
      // The newsroom sidebar (also holds the Senate / Executive Board page links)
      Nav: '@/components/Newsroom/Nav#Nav',
      views: {
        dashboard: {
          Component: '@/components/Newsroom/Today#Today',
        },
      },
    },
  },
  collections: [Users, Media, Logos, Articles, LiveArticles, JobTitles, Layout, OpinionPageLayout, FeaturesPageLayout, SportsPageLayout, NewsPageLayout, StudentGovUpdates, StudentGovTerms, Schools, StaffPageLayout, Submissions, EventSubmissions, DeviceTokens, Redirects, NewsletterSignups],
  globals: [Theme, Seo, GetInvolvedPage],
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
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: postgresAdapter({
    push: process.env.NODE_ENV === 'development' && process.env.PAYLOAD_DISABLE_PUSH !== '1',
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
