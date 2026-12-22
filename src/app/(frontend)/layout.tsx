import type { Metadata, Viewport } from 'next'
import { Manrope, Unbounded } from 'next/font/google'
import { draftMode } from 'next/headers'
import React from 'react'
import { Footer } from '@/components/Footer'
import { Header } from '@/components/Header'
import { getSettings } from '@/lib/payload'
import { isStagingAddress, siteUrl } from '@/lib/site'
import './styles.css'

const display = Unbounded({ subsets: ['latin'], weight: ['500', '700'], variable: '--font-display' })
const body = Manrope({ subsets: ['latin'], weight: ['400', '600', '700'], variable: '--font-body' })

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  // Keep the temporary *.vercel.app address out of search results.
  robots: isStagingAddress ? { index: false, follow: false } : undefined,
  title: { default: 'Southern Communities Council (SCC)', template: '%s · Southern Communities Council' },
  description:
    'The Southern Communities Council is an advocacy, networking and support platform for people and communities from the Global South in New South Wales.',
  openGraph: { siteName: 'Southern Communities Council', locale: 'en_AU', type: 'website', images: ['/logo.png'] },
}

export const viewport: Viewport = { themeColor: '#011640' }

type Settings = Awaited<ReturnType<typeof getSettings>>

/** Tells search engines and AI assistants who SCC is, from the contact details in Site settings. */
function organisationJsonLd(settings: Settings) {
  const data = {
    '@context': 'https://schema.org',
    '@type': 'NGO',
    name: 'Southern Communities Council',
    alternateName: 'SCC',
    url: siteUrl,
    logo: `${siteUrl}/logo.png`,
    slogan: 'Place, People, Peace',
    description:
      'An advocacy, networking and support platform for people and communities from the Global South in New South Wales.',
    email: settings.email || undefined,
    telephone: settings.phones?.[0]?.number || undefined,
    areaServed: { '@type': 'State', name: 'New South Wales' },
    address: (settings.offices || []).map((o) => {
      const [street, ...rest] = o.address.split('\n')
      return { '@type': 'PostalAddress', name: o.name, streetAddress: street, addressLocality: rest.join(', ') || undefined, addressRegion: 'NSW', addressCountry: 'AU' }
    }),
    sameAs: (settings.social || []).map((s) => s.url).filter(Boolean),
  }
  // Escape "<" so text from the admin can never close the script tag.
  return JSON.stringify(data).replace(/</g, '\\u003c')
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const settings = await getSettings()
  const { isEnabled: draft } = await draftMode()
  return (
    <html lang="en-AU" className={`${display.variable} ${body.variable}`}>
      <body>
        <a className="skip" href="#main">
          Skip to content
        </a>
        {draft && (
          <div className="draft-bar">
            You are previewing unpublished changes. <a href="/api/exit-preview">Exit preview</a>
          </div>
        )}
        <Header
          menu={(settings.menu || []).map((m) => ({ label: m.label, url: m.url, children: m.children?.map((c) => ({ label: c.label, url: c.url })) }))}
          button={settings.menuButton}
        />
        <main id="main">{children}</main>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: organisationJsonLd(settings) }} />
        <Footer settings={settings} />
      </body>
    </html>
  )
}
