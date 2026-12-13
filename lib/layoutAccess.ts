import type { Access } from 'payload'
import { isSeniorEditor } from './submissionAccess'

/** Only senior editors and administrators change how the pages are laid out. */
export const layoutAccess: Access = ({ req }) => isSeniorEditor(req.user)
