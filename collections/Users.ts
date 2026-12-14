import { randomBytes } from 'crypto'
import { APIError, type CollectionConfig, type FieldAccess, type Access } from 'payload'
import { refusesAccountChange } from '../lib/adminGuard'
import { getPostHogClient } from '../lib/posthog-server'

type UserWithRoles = {
  id: string | number
  roles?: string[]
}

const isAdminOrEIC: Access = ({ req: { user } }) => {
  const u = user as unknown as UserWithRoles
  return Boolean(u?.roles?.some((role) => ['admin', 'eic'].includes(role)))
}

const isAdminOrEICField: FieldAccess = ({ req: { user } }) => {
  const u = user as unknown as UserWithRoles
  return Boolean(u?.roles?.some((role) => ['admin', 'eic'].includes(role)))
}

const isAdminField: FieldAccess = ({ req: { user } }) => {
  const u = user as unknown as UserWithRoles
  return Boolean(u?.roles?.includes('admin'))
}

export const Users: CollectionConfig = {
  slug: 'users',
  auth: {
    maxLoginAttempts: 5,
    lockTime: 600000, // 10 minutes
    tokenExpiration: 60 * 60 * 24 * 60, // a login lasts 60 days in each browser
    cookies: { secure: process.env.NODE_ENV === 'production' && !process.env.NEXT_PUBLIC_SITE_URL?.startsWith('http:'), sameSite: 'Lax' },
  },
  admin: {
    useAsTitle: 'email',
    defaultColumns: ['firstName', 'lastName', 'roles'],
  },
  access: {
    read: ({ req: { user } }) => {
      if (!user) return false
      const u = user as unknown as UserWithRoles
      if (u.roles?.some((role) => ['admin', 'eic'].includes(role))) return true
      return {
        id: {
          equals: user.id,
        },
      }
    },
    create: isAdminOrEIC,
    update: ({ req: { user } }) => {
      if (!user) return false
      const u = user as unknown as UserWithRoles
      if (u.roles?.some((role) => ['admin', 'eic'].includes(role))) return true
      return {
        id: {
          equals: user.id,
        },
      }
    },
    delete: isAdminOrEIC,
  },
  hooks: {
    beforeDelete: [
      async ({ req, id }) => {
        if (!req.user || (req.user as unknown as UserWithRoles).roles?.includes('admin')) return
        const was = await req.payload.findByID({ collection: 'users', id, depth: 0, req, overrideAccess: true, disableErrors: true })
        const no = refusesAccountChange(req.user as unknown as UserWithRoles, was, 'delete')
        if (no) throw new APIError(no, 403, null, true)
      },
    ],
    beforeChange: [
      ({ data, originalDoc, req }) => {
        const no = refusesAccountChange(req.user as unknown as UserWithRoles | null, originalDoc, data)
        if (no) throw new APIError(no, 403, null, true)
        return data
      },
      async ({ data, operation, originalDoc }) => {
        if (operation !== 'update') {
          return data
        }

        if (data?.retired === true && originalDoc?.retired !== true) {
          // On retirement: scramble the password (account becomes unusable)
          // AND clear the headshot — retired staff don't keep their photo
          // attached, both as a courtesy to alumni and to keep the staff
          // page focused on currently-active people.
          return {
            ...data,
            password: randomBytes(48).toString('base64'),
            sessions: [], // signed out everywhere, rather than when their logins run out
            headshot: null,
          }
        }

        return data
      },
    ],
    afterChange: [
      async ({ doc }) => {
        const posthog = getPostHogClient()
        if (posthog) {
          posthog.identify({
            distinctId: String(doc.id),
            properties: {
              email: doc.email,
              firstName: doc.firstName,
              lastName: doc.lastName,
              name: `${doc.firstName || ''} ${doc.lastName || ''}`.trim() || undefined,
              slug: doc.slug,
              roles: doc.roles,
              blackTheme: doc.blackTheme,
              has_bio: !!doc.bio,
              position_count: doc.positions?.length || 0,
              updatedAt: doc.updatedAt,
              createdAt: doc.createdAt,
            },
          })
          await posthog.flush()
        }
      },
    ],
    afterLogin: [
      async ({ user }) => {
        const posthog = getPostHogClient()
        const doc = user as import('../payload-types').User;
        if (posthog && doc && doc.id) {
          posthog.capture({
            distinctId: String(doc.id),
            event: 'user_logged_in',
          })
          await posthog.flush()
        }
      },
    ],
  },
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'firstName', type: 'text', required: true },
        { name: 'lastName', type: 'text', required: true },
      ],
    },
    {
      name: 'slug',
      type: 'text',
      unique: true,
      index: true,
      admin: {
        position: 'sidebar',
      },
      hooks: {
        beforeValidate: [
          ({ data, value }) => {
            if (value) return value
            if (data?.firstName && data?.lastName) {
              return `${data.firstName}-${data.lastName}`
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, '-')
                .replace(/(^-|-$)+/g, '')
            }
            return value
          },
        ],
      },
    },
    {
      name: 'roles',
      type: 'select',
      hasMany: true,
      defaultValue: ['writer'],
      options: [
        { label: 'Administrator', value: 'admin' },
        // Called `eic` from when it was the editor in chief's alone.
        { label: 'Senior Editor', value: 'eic' },
        { label: 'Section Editor', value: 'editor' },
        { label: 'Writer', value: 'writer' },
      ],
      access: {
        update: isAdminOrEICField,
      },
    },
    {
      name: 'section',
      type: 'select',
      label: 'Assigned Section',
      admin: {
        description: 'Which section this editor manages (only applies to Section Editor role)',
        condition: (data) => data?.roles?.includes('editor'),
      },
      options: [
        { label: 'News', value: 'news' },
        { label: 'Features', value: 'features' },
        { label: 'Opinion', value: 'opinion' },
        { label: 'Sports', value: 'sports' },
      ],
      access: {
        update: isAdminOrEICField,
      },
    },
    // --- 3. PUBLIC PROFILE ---
    {
      name: 'headshot',
      type: 'upload',
      relationTo: 'media',
    },
    {
      name: 'oneLiner',
      type: 'text',
      admin: {
        description: 'A short one-line description (e.g. "is a senior studying computer science")',
      },
    },
    {
      name: 'major',
      type: 'text',
      admin: {
        description: "Format: ECSE '28",
      },
    },
    {
      name: 'bio',
      type: 'richText',
    },
    {
      name: 'positions',
      type: 'array',
      label: 'Positions Held',
      admin: {
        initCollapsed: false,
        components: {
          RowLabel: '@/components/Dashboard/PositionRowLabel#PositionRowLabel',
        },
      },
      fields: [
        {
          name: 'jobTitle',
          type: 'relationship',
          relationTo: 'job-titles',
          required: false,
          label: 'Title',
        },
        {
          type: 'row',
          fields: [
            {
              name: 'startDate',
              type: 'date',
              required: true,
              admin: {
                date: {
                  pickerAppearance: 'dayOnly',
                  displayFormat: 'MMM yyyy',
                },
              },
            },
            {
              name: 'endDate',
              type: 'date',
              label: 'End Date',
              admin: {
                placeholder: 'Current',
                date: {
                  pickerAppearance: 'dayOnly',
                  displayFormat: 'MMM yyyy',
                },
              },
            },
          ],
        },
      ],
    },
    // Photos credited to this staffer that they have taken off their staff
    // page. The gallery is always "everything credited to them, minus these":
    // this can only remove photos, never add one. Stored in users_rels.
    {
      name: 'hiddenPhotos',
      type: 'relationship',
      relationTo: 'media',
      hasMany: true,
      label: 'Photo Portfolio',
      filterOptions: ({ id }) => (id ? { photographer: { equals: id } } : false),
      admin: {
        components: {
          Field: '@/components/admin/PortfolioField#PortfolioField',
        },
      },
    },
    // --- 5. PREFERENCES ---
    {
      name: 'blackTheme',
      type: 'checkbox',
      label: 'Use Black Theme (OLED)',
      defaultValue: false,
      admin: {
        position: 'sidebar',
      },
    },
    {
      name: 'retired',
      type: 'checkbox',
      label: 'Retired',
      defaultValue: false,
      admin: {
        className: 'user-retired-field',
        description:
          'Marks this staffer as retired. Retired staff are shown in the RETIRED section on the staff page as "Poly Emeritus" from the end of their last role through the present, and their password is replaced with a long scrambled value without notifying them.',
      },
      access: {
        update: isAdminOrEICField,
      },
    },
    {
      name: 'latestVersion',
      type: 'text',
      defaultValue: '0.0.0',
      admin: {
        condition: (_, __, { user }) => {
          const currentUser = user as unknown as UserWithRoles | undefined
          return Boolean(currentUser?.roles?.includes('admin'))
        },
        disableListColumn: true,
      },
      access: {
        update: isAdminField,
      },
    },
  ],
}

export default Users
