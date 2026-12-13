import type { Access, CollectionConfig } from 'payload'

const seniorOnly: Access = ({ req: { user } }) => Boolean((user as { roles?: string[] } | null)?.roles?.some((role) => ['admin', 'eic'].includes(role)))

// What was suggested for the staff handbook while it lived here. The handbook
// is in RonanHevenor/typeset-cloud now, which /learn is forwarded to, and its
// suggestions are kept there. These rows stay as a record and don't change.
export const LearnSuggestions: CollectionConfig = {
  slug: 'learn-suggestions',
  labels: {
    singular: 'Handbook suggestion',
    plural: 'Handbook suggestions',
  },
  admin: {
    useAsTitle: 'page',
    defaultColumns: ['page', 'status', 'authorName', 'createdAt'],
    hidden: true,
  },
  access: {
    read: ({ req: { user } }) => Boolean(user),
    create: () => false,
    update: () => false,
    delete: seniorOnly,
  },
  fields: [
    { name: 'page', type: 'text', required: true, index: true },
    // edit, add, remove or move. See lib/learnBlocks.ts for what each one uses.
    { name: 'kind', type: 'text', required: true, defaultValue: 'edit' },
    { name: 'block', type: 'number' },
    { name: 'baseHash', type: 'text' },
    { name: 'html', type: 'textarea' },
    { name: 'anchor', type: 'text' },
    { name: 'target', type: 'text' },
    { name: 'term', type: 'text' },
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
    { name: 'author', type: 'relationship', relationTo: 'users' },
    { name: 'authorName', type: 'text' },
    { name: 'reviewedBy', type: 'relationship', relationTo: 'users' },
    { name: 'reviewedByName', type: 'text' },
    { name: 'reviewedAt', type: 'date' },
  ],
  timestamps: true,
}

export default LearnSuggestions
