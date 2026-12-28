import Link from 'next/link'
import type { SiteSetting } from '@/payload-types'
import { Icon } from './Icon'

export function Footer({ settings }: { settings: SiteSetting }) {
  const year = new Date().getFullYear()
  return (
    <footer className="site-footer">
      <div className="col">
        <div className="footer-top">
          {Boolean(settings.offices?.length) && (
            <div className="footer-offices">
              <h2>Our offices</h2>
              <div className="office-list">
                {settings.offices?.map((o) => (
                  <div className="office" key={o.id}>
                    <h3>{o.name}</h3>
                    <p className="pre">{o.address}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
          <div>
            <h2>Contact us</h2>
            <ul className="footer-contact">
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
            {Boolean(settings.social?.length) && (
              <div className="social">
                {settings.social?.map((s) => (
                  <a key={s.url} href={s.url} aria-label={s.platform} target="_blank" rel="noreferrer">
                    <Icon name={s.platform} />
                  </a>
                ))}
              </div>
            )}
          </div>
          {settings.footerColumns?.map((c) => (
            <div key={c.heading}>
              <h2>{c.heading}</h2>
              <ul>
                {c.links?.map((l) => (
                  <li key={l.url}>
                    <Link href={l.url}>{l.label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <hr />
        <div className="footer-bottom">
          <div>
            {settings.acknowledgement && <p className="acknowledgement">{settings.acknowledgement}</p>}
            {settings.tagline && <p className="tagline">{settings.tagline}</p>}
          </div>
          <div className="legal">
            <p>© {year} Southern Communities Council Inc.</p>
            <p>
              <Link href="/privacy-policy">Privacy policy</Link>
            </p>
            {settings.credit && <p>{settings.credit}</p>}
          </div>
        </div>
      </div>
    </footer>
  )
}
