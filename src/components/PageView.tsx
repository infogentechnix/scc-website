import type { Page } from '@/payload-types'
import { getSettings } from '@/lib/payload'
import { RenderBlocks } from './RenderBlocks'

export async function PageView({ page }: { page: Page }) {
  const settings = await getSettings()
  const isHome = page.slug === 'home'
  return (
    <>
      {!isHome && (
        <section className="page-banner">
          <div className="wrap">
            {page.header?.tag && <div className="tag">{page.header.tag}</div>}
            <h1>{page.header?.heading || page.title}</h1>
            {page.header?.intro && <p className="lead">{page.header.intro}</p>}
          </div>
        </section>
      )}
      <RenderBlocks blocks={page.layout} settings={settings} />
    </>
  )
}
