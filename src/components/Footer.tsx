import Link from 'next/link'
import type { SiteSetting } from '@/payload-types'
import { DotBand } from './DotBand'
import { Icon } from './Icon'

export function Footer({ settings }: { settings: SiteSetting }) {
  const year = new Date().getFullYear()
  return (
    <>
      <DotBand seed={3} />
      <footer className="site-footer">
        <div className="wrap">
          <div className="fgrid">
            <div>
              <Link className="brand" href="/">
                <img src="/logo.png" alt="" width={64} height={64} />
                <span>
                  <strong>Southern Communities Council</strong>
                </span>
              </Link>
              {settings.tagline && <p className="muted">{settings.tagline}</p>}
              <div className="social">
                {settings.social?.map((s) => (
                  <a key={s.url} href={s.url} aria-label={s.platform} target="_blank" rel="noreferrer">
                    <Icon name={s.platform} />
                  </a>
                ))}
              </div>
            </div>
            {settings.footerColumns?.map((col) => (
              <div key={col.heading}>
                <h3>{col.heading}</h3>
                <ul>
                  {col.links?.map((l) => (
                    <li key={l.url}>
                      <Link href={l.url}>{l.label}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            <div>
              <h3>Contact</h3>
              <ul>
                {settings.email && (
                  <li>
                    <a href={`mailto:${settings.email}`}>{settings.email}</a>
                  </li>
                )}
                {settings.phones?.map((p) => (
                  <li key={p.number}>
                    <a href={`tel:${p.number.replace(/\s/g, '')}`}>{p.number}</a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          {settings.acknowledgement && (
            <div className="ack">
              <svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true">
                <g fill="#e6b873">
                  <circle cx="20" cy="20" r="4" fill="#d0703a" />
                  <circle cx="20" cy="9" r="2" />
                  <circle cx="20" cy="31" r="2" />
                  <circle cx="9" cy="20" r="2" />
                  <circle cx="31" cy="20" r="2" />
                  <circle cx="12" cy="12" r="1.6" />
                  <circle cx="28" cy="12" r="1.6" />
                  <circle cx="12" cy="28" r="1.6" />
                  <circle cx="28" cy="28" r="1.6" />
                </g>
              </svg>
              <p>
                <strong>Acknowledgement of Country.</strong> {settings.acknowledgement}
              </p>
            </div>
          )}
          <div className="legal">
            <span>© {year} Southern Communities Council Inc.</span>
            <Link href="/privacy-policy">Privacy policy</Link>
            {settings.credit && <span>{settings.credit}</span>}
          </div>
        </div>
      </footer>
    </>
  )
}
