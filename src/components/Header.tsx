'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { Icon } from './Icon'

export type NavItem = { label: string; url: string; children?: { label: string; url: string }[] | null }

export function Header({ menu, button }: { menu: NavItem[]; button?: { label?: string | null; url?: string | null } | null }) {
  const [open, setOpen] = useState(false)
  const [sub, setSub] = useState<number | null>(null)
  const pathname = usePathname()

  useEffect(() => {
    if (!open && sub === null) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      setSub(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, sub])

  const active = (url: string) => (url === '/' ? pathname === '/' : pathname === url || pathname.startsWith(`${url}/`))

  return (
    <header className="site-header">
      <div className="site-nav">
        <Link className="brand" href="/" aria-label="Southern Communities Council home">
          <img src="/logo.png" alt="" width={72} height={72} />
        </Link>
        <nav
          id="main-nav"
          className={open ? 'nav open' : 'nav'}
          aria-label="Main"
          onClick={(e) => {
            if (!(e.target as HTMLElement).closest('a')) return
            setOpen(false)
            setSub(null)
          }}
        >
          {menu.map((item, i) =>
            item.children?.length ? (
              <div
                className={sub === i ? 'drop show' : 'drop'}
                key={item.label}
                onPointerEnter={(e) => e.pointerType === 'mouse' && setSub(i)}
                onPointerLeave={(e) => e.pointerType === 'mouse' && setSub(null)}
              >
                <button type="button" aria-expanded={sub === i} onClick={() => setSub(sub === i ? null : i)}>
                  <span>{item.label}</span> <Icon name="chevron" size={14} />
                </button>
                <div className="drop-menu">
                  {item.children.map((c) => (
                    <Link key={c.url} href={c.url} aria-current={active(c.url) ? 'page' : undefined}>
                      {c.label}
                    </Link>
                  ))}
                </div>
              </div>
            ) : (
              <Link key={item.url} href={item.url} aria-current={active(item.url) ? 'page' : undefined}>
                <span>{item.label}</span>
              </Link>
            ),
          )}
        </nav>
        <div className="nav-actions">
          {button?.url && button.label && (
            <Link className="btn white" href={button.url}>
              {button.label}
            </Link>
          )}
          <button
            type="button"
            className="menu-btn"
            aria-controls="main-nav"
            aria-expanded={open}
            aria-label={open ? 'Close menu' : 'Open menu'}
            onClick={() => setOpen(!open)}
          >
            <Icon name={open ? 'close' : 'menu'} />
          </button>
        </div>
      </div>
    </header>
  )
}
