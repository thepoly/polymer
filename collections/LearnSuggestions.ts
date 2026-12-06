import type { Access, CollectionConfig, FieldAccess } from 'payload'
import { APIError } from 'payload'
import { getLearnHtml, getLearnPage } from '../lib/learn'
import { sanitizeSuggestion, splitBlocks, SUGGESTION_MAX_LENGTH } from '../lib/learnBlocks'

type StaffUser = { id: number | string; roles?: string[]; firstName?: string; lastName?: string; email?: string }

const asStaff = (user: unknown): StaffUser | null => (user ? (user as StaffUser) : null)

const isEic = (user: unknown): boolean => Boolean(asStaff(user)?.roles?.includes('eic'))

const staffName = (user: StaffUser | null): string =>
  [user?.firstName, user?.lastName].filter(Boolean).join(' ').trim() || 'Staff'

const eicOnly: Access = ({ req: { user } }) => isEic(user)
const neverField: FieldAccess = () => false

// Inline edits to the staff handbook at /learn. Anyone signed in can suggest a
// change to a block of a page; it is shown to every reader as a suggestion and
// only becomes the page's text once someone with the `eic` role approves it.
export const LearnSuggestions: CollectionConfig = {
  slug: 'learn-suggestions',
  labels: {
    singular: 'Handbook suggestion',
    plural: 'Handbook suggestions',
  },
  admin: {
    useAsTitle: 'page',
    defaultColumns: ['page', 'status', 'authorName', 'createdAt'],
  },
  access: {
    read: () => true,
    create: ({ req: { user } }) => Boolean(user),
    update: eicOnly,
    delete: eicOnly,
  },
  hooks: {
    beforeValidate: [
      ({ data, operation, req }) => {
        if (!data || operation !== 'create') return data

        const user = asStaff(req.user)
        if (!user) throw new APIError('Sign in to suggest an edit.', 401)

        const page = typeof data.page === 'string' ? getLearnPage(data.page) : null
        if (!page) throw new APIError('Unknown handbook page.', 400)

        const block = splitBlocks(getLearnHtml(page))[Number(data.block)]
        if (!block || block.hash !== data.baseHash) {
          throw new APIError('That part of the page has changed. Reload and try again.', 409)
        }

        const html = sanitizeSuggestion(typeof data.html === 'string' ? data.html : '')
        if (!html) throw new APIError('A suggestion cannot be empty.', 400)
        if (html.length > SUGGESTION_MAX_LENGTH) throw new APIError('That suggestion is too long.', 400)

        // An editor in chief's own edit needs no second approval.
        const approved = isEic(user) && data.status === 'approved'
        const name = staffName(user)

        return {
          page: page.path,
          block: block.index,
          baseHash: block.hash,
          html,
          status: approved ? 'approved' : 'pending',
          author: user.id,
          authorName: name,
          reviewedBy: approved ? user.id : null,
          reviewedByName: approved ? name : null,
          reviewedAt: approved ? new Date().toISOString() : null,
        }
      },
    ],
    beforeChange: [
      ({ data, operation, originalDoc, req }) => {
        if (operation !== 'update' || !data) return data
        // Stamp who settled it whenever the status changes.
        if (data.status && data.status !== originalDoc?.status) {
          return {
            ...data,
            reviewedBy: req.user?.id ?? null,
            reviewedByName: staffName(asStaff(req.user)),
            reviewedAt: new Date().toISOString(),
          }
        }
        return data
      },
    ],
  },
  fields: [
    { name: 'page', type: 'text', required: true, index: true, access: { update: neverField } },
    { name: 'block', type: 'number', required: true, access: { update: neverField } },
    { name: 'baseHash', type: 'text', required: true, access: { update: neverField } },
    { name: 'html', type: 'textarea', required: true, access: { update: neverField } },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'pending',
      options: [
        { label: 'Pending', value: 'pending' },
        { label: 'Approved', value: 'approved' },
        { label: 'Rejected', value: 'rejected' },
      ],
    },
    { name: 'author', type: 'relationship', relationTo: 'users', access: { update: neverField } },
    { name: 'authorName', type: 'text', access: { update: neverField } },
    { name: 'reviewedBy', type: 'relationship', relationTo: 'users', access: { update: neverField } },
    { name: 'reviewedByName', type: 'text', access: { update: neverField } },
    { name: 'reviewedAt', type: 'date', access: { update: neverField } },
  ],
  timestamps: true,
}

export default LearnSuggestions
