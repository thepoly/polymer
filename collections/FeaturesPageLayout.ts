import type { CollectionConfig } from 'payload'
import { refreshPages } from '../lib/layoutFreshness'
import { layoutAccess } from '../lib/layoutAccess'

const FeaturesPageLayout: CollectionConfig = {
  slug: 'features-page-layout',
  labels: {
    singular: 'Features Layout',
    plural: 'Features Layout',
  },
  admin: {
    useAsTitle: 'name',
    components: {
      views: {
        edit: {
          default: {
            Component: '@/components/Dashboard/FeaturesLayoutEditor#FeaturesLayoutEditor',
          },
        },
      },
    },
  },
  access: {
    read: () => true,
    update: layoutAccess,
    create: layoutAccess,
    delete: layoutAccess,
  },
  hooks: { afterChange: [refreshPages('/features')] },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
      defaultValue: 'Features Layout',
    },
    // JSON blob storing the full layout:
    // Shape: {
    //   onCampus: (number | null)[],     // 4 article slots (indices 0,1 can have images)
    //   featured: (number | null)[],      // 3 slots: 1 large hero + 2 with images
    //   rightArticles: (number | null)[], // 3 slots: 1 with image + 2 text-only
    //   events: Array<{ title, date, time, location? }>
    // }
    {
      name: 'layout',
      type: 'json',
      required: false,
    },
  ],
}

export default FeaturesPageLayout
