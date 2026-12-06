import type { Access, CollectionConfig, FieldAccess } from 'payload'
import { APIError } from 'payload'
import { getLearnHtml, getLearnPage } from '../lib/learn'
import type { PayloadRequest } from 'payload'
import {
  buildItem,
  canApply,
  itemKind,
  itemTitle,
  replay,
  sanitizeSuggestion,
  splitBlocks,
  SUGGESTION_MAX_LENGTH,
  toSuggestionRow,
  type LearnSuggestionRow,
} from '../lib/learnBlocks'

type StaffUser = { id: number | string; roles?: string[]; firstName?: string; lastName?: string; email?: string }

const asStaff = (user: unknown): StaffUser | null => (user ? (user as StaffUser) : null)

const isEic = (user: unknown): boolean => Boolean(asStaff(user)?.roles?.includes('eic'))

const staffName = (user: StaffUser | null): string =>
  [user?.firstName, user?.lastName].filter(Boolean).join(' ').trim() || 'Staff'

// The page as it reads now: the file with every approved suggestion applied.
async function currentText(req: PayloadRequest, page: string, base: string, except?: number | string): Promise<string> {
  const found = await req.payload.find({
    collection: 'learn-suggestions',
    where: { and: [{ page: { equals: page } }, { status: { equals: 'approved' } }] },
    limit: 5000,
    pagination: false,
    depth: 0,
    req,
  })
  const rows = found.docs.filter((doc) => doc.id !== except).map((doc) => toSuggestionRow(doc as unknown as Record<string, unknown>))
  return replay(base, page, rows).html
}

const CHANGED = 'That part of the page has changed. Reload and try again.'

const eicOnly: Access = ({ req: { user } }) => isEic(user)
const neverField: FieldAccess = () => false

// Inline edits to the staff handbook at /learn. Anyone signed in can suggest a
// change to a page, or on the Style Guide and Kickers pages add, remove or move an item; it is shown to every reader as a suggestion and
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
      async ({ data, operation, req }) => {
        if (!data || operation !== 'create') return data

        const user = asStaff(req.user)
        if (!user) throw new APIError('Sign in to suggest an edit.', 401)

        const page = typeof data.page === 'string' ? getLearnPage(data.page) : null
        if (!page) throw new APIError('Unknown handbook page.', 400)

        const kind = data.kind === 'add' || data.kind === 'remove' || data.kind === 'move' ? data.kind : 'edit'
        if (kind !== 'edit' && !itemKind(page.path)) throw new APIError('That page can’t be rearranged.', 400)

        const state = await currentText(req, page.path, getLearnHtml(page))
        const typed = (value: unknown) => (typeof value === 'string' ? value : '')

        // Only what this kind of suggestion needs is kept, rebuilt on the server.
        const change: Pick<LearnSuggestionRow, 'kind' | 'block' | 'baseHash' | 'html' | 'anchor' | 'target' | 'term'> = {
          kind,
          block: null,
          baseHash: null,
          html: null,
          anchor: null,
          target: null,
          term: null,
        }

        if (kind === 'edit') {
          const block = splitBlocks(state)[Number(data.block)]
          if (!block || block.hash !== data.baseHash) throw new APIError(CHANGED, 409)
          const html = sanitizeSuggestion(typed(data.html))
          if (!html) throw new APIError('A suggestion cannot be empty.', 400)
          if (html.length > SUGGESTION_MAX_LENGTH) throw new APIError('That suggestion is too long.', 400)
          Object.assign(change, { block: block.index, baseHash: block.hash, html })
        } else if (kind === 'add') {
          if (typed(data.html).length > SUGGESTION_MAX_LENGTH) throw new APIError('That is too long.', 400)
          const built = buildItem(state, page.path, { term: typed(data.term), html: typed(data.html), anchor: typed(data.anchor) })
          if (typeof built === 'string') throw new APIError(built, 400)
          Object.assign(change, built)
        } else {
          const anchor = typed(data.anchor)
          const term = itemTitle(state, page.path, anchor)
          if (term === null) throw new APIError(CHANGED, 409)
          Object.assign(change, { anchor, term, target: kind === 'move' ? typed(data.target).slice(0, 100) : null })
        }

        const now = new Date().toISOString()
        if (!canApply(state, page.path, { ...change, id: 0, status: 'approved', createdAt: now })) {
          throw new APIError(CHANGED, 409)
        }

        // An editor in chief's own edit needs no second approval.
        const approved = isEic(user) && data.status === 'approved'
        const name = staffName(user)

        return {
          page: page.path,
          ...change,
          status: approved ? 'approved' : 'pending',
          author: user.id,
          authorName: name,
          reviewedBy: approved ? user.id : null,
          reviewedByName: approved ? name : null,
          reviewedAt: approved ? now : null,
        }
      },
    ],
    beforeChange: [
      async ({ data, operation, originalDoc, req }) => {
        if (operation !== 'update' || !data) return data
        if (!data.status || data.status === originalDoc?.status) return data

        // Approving only works while the suggestion still fits the page.
        if (data.status === 'approved' && originalDoc) {
          const page = getLearnPage(String(originalDoc.page))
          const row = toSuggestionRow(originalDoc as Record<string, unknown>)
          const fits = page && canApply(await currentText(req, page.path, getLearnHtml(page), originalDoc.id), page.path, row)
          if (!fits) throw new APIError('The page has changed since this was suggested. Reject it and make the change again.', 409)
        }

        // Stamp who settled it.
        return {
          ...data,
          reviewedBy: req.user?.id ?? null,
          reviewedByName: staffName(asStaff(req.user)),
          reviewedAt: new Date().toISOString(),
        }
      },
    ],
  },
  fields: [
    { name: 'page', type: 'text', required: true, index: true, access: { update: neverField } },
    // edit, add, remove or move. See lib/learnBlocks.ts for what each one uses.
    { name: 'kind', type: 'text', required: true, defaultValue: 'edit', access: { update: neverField } },
    { name: 'block', type: 'number', access: { update: neverField } },
    { name: 'baseHash', type: 'text', access: { update: neverField } },
    { name: 'html', type: 'textarea', access: { update: neverField } },
    { name: 'anchor', type: 'text', access: { update: neverField } },
    { name: 'target', type: 'text', access: { update: neverField } },
    { name: 'term', type: 'text', access: { update: neverField } },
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
