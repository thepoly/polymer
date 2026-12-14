import type { CollectionConfig } from 'payload'
import { seniorEditors } from '../lib/submissionAccess'
import { dropFiles } from '../lib/submissionFiles'

const Submissions: CollectionConfig = {
  slug: 'submissions',
  labels: {
    singular: 'Submission',
    plural: 'Submissions',
  },
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'opinionType', 'authorName', 'status', 'createdAt'],
    group: 'Content',
  },
  hooks: {
    afterDelete: [
      async ({ doc }) => {
        await dropFiles(doc?.files).catch((err) => console.error('[submissions] files not deleted:', err))
      },
    ],
  },
  access: {
    read: seniorEditors,
    // Only through the site's own form or app route, which count how many come.
    create: () => false,
    update: seniorEditors,
    delete: ({ req: { user } }) => {
      if (!user) return false
      const roles = (user as unknown as { roles?: string[] }).roles || []
      return roles.includes('admin')
    },
  },
  fields: [
    {
      name: 'title',
      type: 'text',
      required: true,
      label: 'Article Title',
    },
    {
      name: 'opinionType',
      type: 'select',
      required: true,
      label: 'Type',
      options: [
        { label: 'Tip', value: 'tip' },
        { label: 'Opinion', value: 'opinion' },
        { label: 'Column', value: 'column' },
        { label: 'Staff Editorial', value: 'staff-editorial' },
        { label: 'Editorial Notebook', value: 'editorial-notebook' },
        { label: 'Endorsement', value: 'endorsement' },
        { label: 'Top Hat', value: 'top-hat' },
        { label: 'Candidate Profile', value: 'candidate-profile' },
        { label: 'Letter to the Editor', value: 'letter-to-the-editor' },
        { label: "The Poly's Recommendations", value: 'polys-recommendations' },
        { label: "Editor's Notebook", value: 'editors-notebook' },
        { label: 'Derby', value: 'derby' },
        { label: 'Other', value: 'other' },
      ],
    },
    {
      name: 'authorName', // nothing, when it's anonymous
      type: 'text',
      label: 'Author Name',
    },
    {
      name: 'contact',
      type: 'text',
      label: 'Preferred Contact',
      admin: {
        description: 'Email, phone, or other preferred method of contact',
      },
    },
    {
      name: 'featuredImage',
      type: 'upload',
      relationTo: 'media',
      label: 'Featured Image',
    },
    {
      name: 'featuredImageCaption',
      type: 'text',
      label: 'Image Caption',
    },
    {
      name: 'content',
      type: 'textarea',
      required: true,
      label: 'Content',
    },
    {
      // what came with it: see lib/submissionFiles
      name: 'files',
      type: 'json',
      access: { create: () => false, update: () => false },
      admin: { hidden: true },
    },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'new',
      options: [
        { label: 'New', value: 'new' },
        { label: 'Reviewed', value: 'reviewed' },
        { label: 'Published', value: 'published' },
        { label: 'Rejected', value: 'rejected' },
      ],
      admin: {
        position: 'sidebar',
      },
    },
  ],
}

export default Submissions
