import type { Access, CollectionConfig } from 'payload'

type UserWithRoles = { roles?: string[] }

const isAdminOrEic: Access = ({ req: { user } }) => {
  const u = user as unknown as UserWithRoles
  return Boolean(u?.roles?.some((role) => role === 'admin' || role === 'eic'))
}

/**
 * Emails readers leave in the homepage's newsletter box before the newsletter
 * launches. Written only by POST /api/newsletter (anonymous, rate limited,
 * de-duplicated); readable by admins and the EIC, who export the list when an
 * email service is chosen. Nobody can edit an entry; admins can delete one
 * (a reader asking to be removed).
 */
const NewsletterSignups: CollectionConfig = {
  slug: 'newsletter-signups',
  labels: {
    singular: 'Newsletter sign-up',
    plural: 'Newsletter sign-ups',
  },
  admin: {
    useAsTitle: 'email',
    defaultColumns: ['email', 'source', 'createdAt'],
    description:
      'Readers who asked for the newsletter before it launched. Export this list when the email service is set up.',
  },
  access: {
    read: isAdminOrEic,
    create: () => false,
    update: () => false,
    delete: ({ req: { user } }) => Boolean((user as unknown as UserWithRoles)?.roles?.includes('admin')),
  },
  fields: [
    {
      name: 'email',
      type: 'email',
      required: true,
      unique: true,
      index: true,
    },
    {
      // Where the reader signed up (e.g. "homepage"), for when there's more than one box
      name: 'source',
      type: 'text',
    },
  ],
  timestamps: true,
}

export default NewsletterSignups
