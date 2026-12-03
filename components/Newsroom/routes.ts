/**
 * Where the admin lives. The app mounts Payload at /newsroom
 * (app/(payload)/newsroom) and redirects /admin there, but Payload's own
 * config keeps the default `routes.admin` ('/admin'), so links must use this
 * instead of `payload.config.routes.admin`.
 */
export const NEWSROOM = '/newsroom'
