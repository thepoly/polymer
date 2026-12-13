import type { Access, Field, FieldAccess } from 'payload'

type Person = { roles?: string[] | null; retired?: boolean | null } | null | undefined

/** Anyone with an account who hasn't left. */
export const isActive = (user: Person): boolean => Boolean(user && !user.retired)
export const isEditor = (user: Person): boolean => isActive(user) && Boolean(user?.roles?.some((role) => ['admin', 'eic', 'editor'].includes(role)))

export const activeStaff: Access = ({ req }) => isActive(req.user as Person)
const editorsField: FieldAccess = ({ req }) => isEditor(req.user as Person)

/** Everyone works through what readers send in, so anyone may set its status; only editors change what the reader wrote. */
export const onlyEditorsButStatus = (fields: Field[]): Field[] =>
  fields.map((field) => ('name' in field && field.name !== 'status' ? ({ ...field, access: { update: editorsField } } as Field) : field))
