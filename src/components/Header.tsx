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
    setOpen(false)
    setSub(null)
  }, [pathname])

  const active = (url: string) => url !== '/' && pathname.startsWith(url)

  return (
    <header className="site-header">
      <div className="wrap header-row">
        <Link className="brand" href="/">
          <img src="/logo.png" alt="" width={44} height={44} />
          <span>
            <strong>SCC</strong>
            <small>Southern Communities Council</small>
          </span>
        </Link>
        <nav id="main-nav" className={open ? 'nav open' : 'nav'} aria-label="Main">
          {menu.map((item, i) =>
            item.children?.length ? (
              <div className={sub === i ? 'drop show' : 'drop'} key={item.label} onMouseLeave={() => setSub(null)}>
                <button
                  type="button"
                  aria-expanded={sub === i}
                  onClick={() => setSub(sub === i ? null : i)}
                  onMouseEnter={() => setSub(i)}
                >
                  {item.label} <Icon name="chevron" size={16} />
                </button>
                <div className="drop-menu">
                  {item.children.map((c) => (
                    <Link key={c.url} href={c.url} className={active(c.url) ? 'on' : ''}>
                      {c.label}
                    </Link>
                  ))}
                </div>
              </div>
            ) : (
              <Link key={item.url} href={item.url} className={active(item.url) ? 'on' : ''}>
                {item.label}
              </Link>
            ),
          )}
          {button?.url && button.label && (
            <Link className="btn solid nav-cta" href={button.url}>
              {button.label}
            </Link>
          )}
        </nav>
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
    </header>
  )
}
