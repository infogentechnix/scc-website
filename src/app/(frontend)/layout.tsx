import type { Metadata, Viewport } from 'next'
import { Manrope, Unbounded } from 'next/font/google'
import { draftMode } from 'next/headers'
import React from 'react'
import { Footer } from '@/components/Footer'
import { Header } from '@/components/Header'
import { getSettings } from '@/lib/payload'
import './styles.css'

const display = Unbounded({ subsets: ['latin'], weight: ['500', '700'], variable: '--font-display' })
const body = Manrope({ subsets: ['latin'], weight: ['400', '600', '700'], variable: '--font-body' })

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000'),
  title: { default: 'Southern Communities Council (SCC)', template: '%s · Southern Communities Council' },
  description:
    'The Southern Communities Council is an advocacy, networking and support platform for people and communities from the Global South in New South Wales.',
  openGraph: { siteName: 'Southern Communities Council', images: ['/logo.png'] },
}

export const viewport: Viewport = { themeColor: '#011640' }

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
        <Footer settings={settings} />
      </body>
    </html>
  )
}
