'use client'
import { Button, Link, useAuth, useDocumentInfo } from '@payloadcms/ui'
import { usePathname } from 'next/navigation'

const useIsAdmin = () => (useAuth().user as { role?: string } | null)?.role === 'admin'

/** In the admin menu */
export function NavLink() {
  const current = usePathname() === '/admin/business-cards'
  if (!useIsAdmin()) return null
  return (
    <Link className="nav__link" href="/admin/business-cards" aria-current={current ? 'page' : undefined}>
      {current && <div className="nav__link-indicator" />}
      <span className="nav__link-label">Business cards</span>
    </Link>
  )
}

/** Beside a board member's details */
export function MemberButton() {
  const { id } = useDocumentInfo()
  if (!useIsAdmin()) return null
  if (!id) return <p className="card-maker__note card-maker__link">Save this board member to make their business card.</p>
  return (
    <div className="card-maker__link">
      <Button buttonStyle="secondary" el="link" to={`/admin/business-cards?member=${id}`} margin={false}>
        Make business card
      </Button>
    </div>
  )
}
