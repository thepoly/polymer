import type { Access } from 'payload'

type Person = { roles?: string[] | null; retired?: boolean | null } | null | undefined

export const isSeniorEditor = (user: Person): boolean => Boolean(user && !user.retired && user.roles?.some((role) => role === 'admin' || role === 'eic'))

/** What readers send in, some of it in confidence, is for the senior editors alone. */
export const seniorEditors: Access = ({ req }) => isSeniorEditor(req.user as Person)
