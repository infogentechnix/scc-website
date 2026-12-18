import type { Access, FieldAccess, PayloadRequest } from 'payload'

export type Permission = 'gallery' | 'events' | 'news' | 'board' | 'forms'

type SessionUser = {
  id: number | string
  role?: 'admin' | 'editor' | null
  permissions?: Permission[] | null
  assignedPages?: (number | string | { id: number | string })[] | null
}

const getUser = (req: PayloadRequest) => req.user as SessionUser | null | undefined

export const isAdminUser = (user?: SessionUser | null) => Boolean(user && user.role === 'admin')

export const isAdmin: Access = ({ req }) => isAdminUser(getUser(req))

export const isAdminField: FieldAccess = ({ req }) => isAdminUser(getUser(req))

export const isLoggedIn: Access = ({ req }) => Boolean(req.user)

/** Admins, or editors who were given this permission. */
export const can =
  (permission: Permission): Access =>
  ({ req }) => {
    const user = getUser(req)
    if (!user) return false
    if (isAdminUser(user)) return true
    return Boolean(user.permissions?.includes(permission))
  }

/** Anyone sees published documents; signed-in users also see drafts. */
export const publishedOrLoggedIn: Access = ({ req }) => {
  if (req.user) return true
  return { _status: { equals: 'published' } }
}

/** Admins edit every page; editors edit only the pages assigned to them. */
export const canEditPage: Access = ({ req }) => {
  const user = getUser(req)
  if (!user) return false
  if (isAdminUser(user)) return true
  const ids = (user.assignedPages || []).map((p) => (typeof p === 'object' ? p.id : p))
  if (!ids.length) return false
  return { id: { in: ids } }
}

/** Admins see every user; everyone else only themselves. */
export const adminOrSelf: Access = ({ req }) => {
  const user = getUser(req)
  if (!user) return false
  if (isAdminUser(user)) return true
  return { id: { equals: user.id } }
}
