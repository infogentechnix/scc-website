import Link from 'next/link'
import { RichText } from '@payloadcms/richtext-lexical/react'
import type { Page, SiteSetting } from '@/payload-types'
import { getClient, isDraft } from '@/lib/payload'
import { asMedia, formatDate, mediaUrl } from '@/lib/media'
import { ContactForm, DonationForm, MembershipForm } from './Forms'
import { GalleryStrip, type StripPhoto } from './GalleryStrip'
import { Hero3DScene } from './TurtleScene'
import { Icon } from './Icon'

type Block = NonNullable<Page['layout']>[number]
type B<T extends Block['blockType']> = Extract<Block, { blockType: T }>
type Btn = { label: string; url: string; style?: ('solid' | 'outline') | null; id?: string | null }

export function Buttons({ items }: { items?: Btn[] | null }) {
  if (!items?.length) return null
  return (
    <div className="row">
      {items.map((b) => (
        <Link key={b.id || b.url} className={b.style === 'solid' ? 'btn solid' : 'btn'} href={b.url}>
          <span>{b.label}</span>
        </Link>
      ))}
    </div>
  )
}

function Intro({ heading, intro }: { heading?: string | null; intro?: string | null }) {
  return (
    <>
      {heading && <h2>{heading}</h2>}
      {intro && <p className="lead">{intro}</p>}
    </>
  )
}

/** Pictures for the action cards, chosen by the card's icon. Icons without one show the icon itself. */
const cardPictures: Partial<Record<string, string>> = {
  heart: '/cards/donate.webp',
  people: '/cards/volunteer.webp',
  calendar: '/cards/events.webp',
}

function Cards({ b }: { b: B<'actionCards'> }) {
  return (
    <div className="actions">
      {b.cards?.map((c) => {
        const picture = cardPictures[c.icon || '']
        return (
          <Link className="action-card" href={c.url} key={c.id}>
            {picture && <img src={picture} alt="" />}
            <div>
              <h2>{c.title}</h2>
              {c.text && <p>{c.text}</p>}
              {!picture && <Icon name={c.icon || 'star'} size={30} />}
            </div>
          </Link>
        )
      })}
    </div>
  )
}

/** The 3D banner. Action cards that come straight after it sit inside the scene. */
function Hero({ b, cards }: { b: B<'hero3d'>; cards?: B<'actionCards'> }) {
  return (
    <section className="hero">
      <Hero3DScene />
      <div className="hero-copy col">
        <h1>{b.heading}</h1>
        {b.text && <p className="lead">{b.text}</p>}
        <Buttons items={b.buttons} />
        {b.tag && <p className="motto">{b.tag}</p>}
      </div>
      {cards && <Cards b={cards} />}
    </section>
  )
}

function TextImage({ b }: { b: B<'textImage'> }) {
  const imgs = (b.images || []).map(asMedia).filter((m) => m !== null)
  const many = imgs.length > 2
  return (
    <section className="panel">
      <div className={b.imageSide === 'left' ? 'split flip' : 'split'}>
        <div className="split-copy">
          {b.heading && <h2>{b.heading}</h2>}
          {b.body && <RichText data={b.body} className="prose" />}
          <Buttons items={b.buttons} />
        </div>
        {imgs.length > 0 && (
          <div className={many ? 'collage' : 'frames'}>
            {imgs.slice(0, 6).map((m) => (
              <div className="frame" key={m.id}>
                <img src={mediaUrl(m, many ? 'card' : 'large')!} alt={m.alt} loading="lazy" style={{ objectPosition: `${m.focalX ?? 50}% ${m.focalY ?? 50}%` }} />
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

/** The home page's version of a text block with many pictures: its photos, then the newest gallery photos, in a moving strip. */
async function GalleryPanel({ b }: { b: B<'textImage'> }) {
  const payload = await getClient()
  const { docs } = await payload.find({ collection: 'gallery-albums', where: { hidden: { not_equals: true } }, sort: '-date', limit: 10, depth: 1 })
  const all = [...(b.images || []), ...docs.flatMap((a) => a.photos || [])].map(asMedia).filter((m) => m !== null)
  const photos: StripPhoto[] = [...new Map(all.map((m) => [m.id, m])).values()].slice(0, 14).map((m) => ({
    id: m.id,
    src: mediaUrl(m, 'card')!,
    ratio: Math.min(1.5, Math.max(0.8, (m.width || 4) / (m.height || 3))),
    position: `${m.focalX ?? 50}% ${m.focalY ?? 50}%`,
  }))
  return (
    <section className="panel gallery-panel">
      <div className="split top">
        {b.heading && <h2>{b.heading}</h2>}
        <div className="split-form">
          {b.body && <RichText data={b.body} className="prose" />}
          <Buttons items={b.buttons} />
        </div>
      </div>
      <GalleryStrip photos={photos} />
    </section>
  )
}

/** A two-column list. On the home page the descriptions fold away so all the names can be scanned at once. */
function CardsGrid({ b, fold }: { b: B<'cardsGrid'>; fold: boolean }) {
  return (
    <section className="services">
      <div className="col">
        {(b.heading || b.intro) && (
          <div className="services-intro">
            <Intro heading={b.heading} intro={b.intro} />
          </div>
        )}
        <div className="rows">
          {b.cards?.map((c) => {
            const title = c.url ? <Link href={c.url}>{c.title}</Link> : c.title
            return fold && c.text ? (
              <details className="row-item" key={c.id}>
                <summary>
                  <h3>{c.title}</h3>
                  <Icon name="plus" />
                </summary>
                <p>
                  {c.text} {c.url && <Link href={c.url}>Read more</Link>}
                </p>
              </details>
            ) : (
              <div className="row-item" key={c.id}>
                <h3>{title}</h3>
                {c.text && <p>{c.text}</p>}
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

function List({ b }: { b: B<'list'> }) {
  return (
    <section className="services">
      <div className="col">
        <Intro heading={b.heading} intro={b.intro} />
        <ul className="rows">
          {b.items?.map((it) => (
            <li className="row-item" key={it.id}>
              {it.text}
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

function Notes({ b }: { b: B<'certification'> }) {
  return (
    <div className="notes">
      {b.heading && <h3>{b.heading}</h3>}
      {b.badge && <p>{b.badge}</p>}
      {b.text && <p>{b.text}</p>}
    </div>
  )
}

/** A white panel with a call to action. A certification straight after it becomes its small print. The home page's is a compact card beside the logo. */
function Callout({ b, cert, seal }: { b: B<'callout'>; cert?: B<'certification'>; seal: boolean }) {
  const copy = (
    <>
      {b.heading && <h2>{b.heading}</h2>}
      {b.text && <p className="callout-text">{b.text}</p>}
      <Buttons items={b.buttons} />
    </>
  )
  if (!seal)
    return (
      <section className="panel callout">
        {copy}
        {cert && <Notes b={cert} />}
      </section>
    )
  return (
    <section className="panel join-card">
      <div className="seal">
        <img src="/logo.png" alt="Southern Communities Council logo" width={150} height={150} loading="lazy" />
        <svg viewBox="0 0 446 446" aria-hidden="true">
          <circle cx="223" cy="223" r="221" pathLength="1" />
        </svg>
      </div>
      <div>{copy}</div>
      {cert && <Notes b={cert} />}
    </section>
  )
}

const findEvents = async (b: B<'eventsList'>) => {
  const payload = await getClient()
  const draft = await isDraft()
  const now = new Date().toISOString()
  const { docs } = await payload.find({
    collection: 'events',
    where: b.showPast ? { startDate: { less_than: now } } : { or: [{ startDate: { greater_than_equal: now } }, { endDate: { greater_than_equal: now } }] },
    sort: b.showPast ? '-startDate' : 'startDate',
    limit: b.limit || 6,
    depth: 1,
    draft,
    overrideAccess: draft,
  })
  return docs.map((e) => ({ id: e.id, href: `/event/${e.slug}`, title: e.title, date: formatDate(e.startDate, true), place: e.location, text: e.summary, image: mediaUrl(e.image) }))
}

const findNews = async (b: B<'newsList'>) => {
  const payload = await getClient()
  const draft = await isDraft()
  const { docs } = await payload.find({ collection: 'posts', sort: '-publishedDate', limit: b.limit || 6, depth: 1, draft, overrideAccess: draft })
  return docs.map((p) => ({ id: p.id, href: `/${p.slug}`, title: p.title, date: formatDate(p.publishedDate), place: null, text: p.excerpt, image: mediaUrl(p.image) }))
}

const emptyText = (b: B<'eventsList'> | B<'newsList'>) =>
  b.blockType === 'newsList' ? 'News posts will appear here soon.' : b.showPast ? 'Past events will be listed here.' : 'There are currently no events scheduled.'

const findItems = (b: B<'eventsList'> | B<'newsList'>) => (b.blockType === 'newsList' ? findNews(b) : findEvents(b))

/** Events and news side by side, as on the home page. */
async function Updates({ pair }: { pair: (B<'eventsList'> | B<'newsList'>)[] }) {
  const lists = await Promise.all(pair.map(findItems))
  return (
    <section className="updates">
      <div className="col updates-grid">
        {pair.map((b, i) => (
          <div key={b.id || i}>
            <h2>{b.heading || (b.blockType === 'newsList' ? 'News' : 'Events')}</h2>
            {lists[i].length ? (
              <ul>
                {lists[i].map((it) => (
                  <li key={it.id}>
                    <Link href={it.href}>{it.title}</Link>
                    <p>{[it.date, it.place].filter(Boolean).join(', ')}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="empty">{emptyText(b)}</p>
            )}
          </div>
        ))}
      </div>
    </section>
  )
}

async function Listing({ b }: { b: B<'eventsList'> | B<'newsList'> }) {
  const items = await findItems(b)
  if (!items.length && b.blockType === 'eventsList' && b.showPast) return null
  return (
    <section className="listing">
      <div className="col">
        <Intro heading={b.heading} intro={b.intro} />
        {items.length ? (
          <div className="tiles">
            {items.map((it) => (
              <Link className="tile" href={it.href} key={it.id}>
                {it.image && <img src={it.image} alt="" loading="lazy" />}
                <div>
                  <h3>{it.title}</h3>
                  <p className="meta">{[it.date, it.place].filter(Boolean).join(', ')}</p>
                  {it.text && <p>{it.text}</p>}
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <p className="empty">{emptyText(b)}</p>
        )}
      </div>
    </section>
  )
}

async function GalleryList({ b }: { b: B<'galleryList'> }) {
  const payload = await getClient()
  const { docs } = await payload.find({
    collection: 'gallery-albums',
    where: { hidden: { not_equals: true } },
    sort: '-date',
    limit: b.limit || 100,
    depth: 1,
  })
  return (
    <section className="panel wide">
      <Intro heading={b.heading} intro={b.intro} />
      <div className="albums">
        {docs.map((a) => {
          const cover = a.cover || a.photos?.[0]
          const count = a.photos?.length || 0
          return (
            <Link className="album" href={`/our-gallery/${a.slug}`} key={a.id}>
              <div className="frame">{mediaUrl(cover) && <img src={mediaUrl(cover, 'card')!} alt="" loading="lazy" />}</div>
              <h3>{a.title}</h3>
              <p className="meta">
                {formatDate(a.date)}, {count} photo{count === 1 ? '' : 's'}
                {a.source && a.source !== 'manual' ? `, from ${a.source === 'facebook' ? 'Facebook' : 'Instagram'}` : ''}
              </p>
            </Link>
          )
        })}
      </div>
    </section>
  )
}

async function BoardList({ b }: { b: B<'boardList'> }) {
  const payload = await getClient()
  const { docs } = await payload.find({ collection: 'board-members', sort: 'order', limit: 100, depth: 1 })
  return (
    <section className="panel wide">
      <Intro heading={b.heading} intro={b.intro} />
      <div className="board">
        {docs.map((m) => (
          <article className="person" key={m.id}>
            {mediaUrl(m.photo) ? (
              <img src={mediaUrl(m.photo, 'thumb')!} alt={m.name} loading="lazy" />
            ) : (
              <div className="avatar" aria-hidden="true">
                {m.name
                  .split(' ')
                  .map((w) => w[0])
                  .slice(0, 2)
                  .join('')}
              </div>
            )}
            <div>
              <h2>{m.name}</h2>
              {m.position && <p className="meta">{m.position}</p>}
              {m.bio && <p className="pre">{m.bio}</p>}
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}

function ContactDetails({ b, settings }: { b: B<'contactDetails'>; settings: SiteSetting }) {
  return (
    <section className="panel">
      <div className="split top">
        <div className="split-copy">
          <Intro heading={b.heading} intro={b.intro} />
          <ul className="contact-list">
            {settings.phones?.map((p) => (
              <li key={p.number}>
                <a href={`tel:${p.number.replace(/\s/g, '')}`}>{p.number}</a>
              </li>
            ))}
            {settings.email && (
              <li>
                <a href={`mailto:${settings.email}`}>{settings.email}</a>
              </li>
            )}
          </ul>
          <div className="office-list">
            {settings.offices?.map((o) => (
              <div className="office" key={o.id}>
                <h3>{o.name}</h3>
                <p className="pre">{o.address}</p>
                {o.phone && <p>{o.phone}</p>}
              </div>
            ))}
          </div>
        </div>
        {b.showForm && (
          <div className="split-form">
            <h2 className="h-sm">Have a question? Drop us a line</h2>
            <ContactForm />
          </div>
        )}
      </div>
    </section>
  )
}

function Bank({ settings }: { settings: SiteSetting }) {
  const bk = settings.bank
  if (!bk?.bsb && !bk?.accountNumber) return null
  return (
    <div className="bank">
      <h3>Bank account details</h3>
      <dl>
        {bk.accountName && (
          <>
            <dt>Account name</dt>
            <dd>{bk.accountName}</dd>
          </>
        )}
        {bk.bsb && (
          <>
            <dt>BSB</dt>
            <dd>{bk.bsb}</dd>
          </>
        )}
        {bk.accountNumber && (
          <>
            <dt>Account number</dt>
            <dd>{bk.accountNumber}</dd>
          </>
        )}
      </dl>
    </div>
  )
}

function FormSection({ b, settings }: { b: B<'form'>; settings: SiteSetting }) {
  const Form = b.form === 'membership' ? MembershipForm : b.form === 'donation' ? DonationForm : ContactForm
  return (
    <section className="panel">
      <div className="split top">
        <div className="split-copy sticky">
          <Intro heading={b.heading} intro={b.intro} />
          {b.showBankDetails && <Bank settings={settings} />}
        </div>
        <div className="split-form">
          <Form />
        </div>
      </div>
    </section>
  )
}

export async function RenderBlocks({ blocks, settings, isHome = false }: { blocks: Page['layout']; settings: SiteSetting; isHome?: boolean }) {
  if (!blocks?.length) return null
  const out: React.ReactNode[] = []
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i]
    const next = blocks[i + 1]
    const key = b.id || i
    switch (b.blockType) {
      case 'hero3d': {
        const cards = next?.blockType === 'actionCards' ? next : undefined
        if (cards) i++
        out.push(<Hero key={key} b={b} cards={cards} />)
        break
      }
      case 'actionCards':
        out.push(
          <section className="listing" key={key}>
            <Cards b={b} />
          </section>,
        )
        break
      case 'textImage':
        out.push(isHome && (b.images?.length || 0) > 2 ? <GalleryPanel key={key} b={b} /> : <TextImage key={key} b={b} />)
        break
      case 'cardsGrid':
        out.push(<CardsGrid key={key} b={b} fold={isHome} />)
        break
      case 'list':
        out.push(<List key={key} b={b} />)
        break
      case 'callout': {
        const cert = next?.blockType === 'certification' ? next : undefined
        if (cert) i++
        out.push(<Callout key={key} b={b} cert={cert} seal={isHome} />)
        break
      }
      case 'certification':
        out.push(
          <section className="panel callout" key={key}>
            <Notes b={b} />
          </section>,
        )
        break
      case 'richText':
        out.push(
          <section className="panel" key={key}>
            <RichText data={b.content} className="prose reading" />
          </section>,
        )
        break
      case 'eventsList':
      case 'newsList':
        if (isHome && (next?.blockType === 'eventsList' || next?.blockType === 'newsList')) {
          i++
          out.push(<Updates key={key} pair={[b, next]} />)
        } else out.push(<Listing key={key} b={b} />)
        break
      case 'galleryList':
        out.push(<GalleryList key={key} b={b} />)
        break
      case 'boardList':
        out.push(<BoardList key={key} b={b} />)
        break
      case 'contactDetails':
        out.push(<ContactDetails key={key} b={b} settings={settings} />)
        break
      case 'form':
        out.push(<FormSection key={key} b={b} settings={settings} />)
        break
      case 'buttons':
        out.push(
          <div className="col" key={key}>
            <Buttons items={b.buttons} />
          </div>,
        )
        break
    }
  }
  return <>{out}</>
}
