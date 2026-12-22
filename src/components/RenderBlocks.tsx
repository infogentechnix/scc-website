import Link from 'next/link'
import { RichText } from '@payloadcms/richtext-lexical/react'
import type { Page, SiteSetting } from '@/payload-types'
import { getClient, isDraft } from '@/lib/payload'
import { asMedia, formatDate, mediaUrl } from '@/lib/media'
import { DotBand } from './DotBand'
import { ContactForm, DonationForm, MembershipForm, type MembershipLevel } from './Forms'
import { Hero3DScene } from './Hero3D'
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
          {b.label}
        </Link>
      ))}
    </div>
  )
}

function Intro({ tag, heading, intro, as: H = 'h2' }: { tag?: string | null; heading?: string | null; intro?: string | null; as?: 'h1' | 'h2' }) {
  return (
    <>
      {tag && <div className="tag">{tag}</div>}
      {heading && <H>{heading}</H>}
      {intro && <p className="muted lead">{intro}</p>}
    </>
  )
}

function Hero({ b }: { b: B<'hero3d'> }) {
  return (
    <section className="hero">
      <Hero3DScene logoUrl="/logo.png" />
      <div className="hero-copy">
        <div className="wrap">
          <div className="txt">
            {b.tag && <div className="tag">{b.tag}</div>}
            <h1>{b.heading}</h1>
            {b.text && <p>{b.text}</p>}
            <Buttons items={b.buttons} />
          </div>
        </div>
      </div>
    </section>
  )
}

function ActionCards({ b, afterHero }: { b: B<'actionCards'>; afterHero: boolean }) {
  return (
    <div className={afterHero ? 'wrap cta lift' : 'wrap cta'}>
      {b.cards?.map((c) => (
        <Link className="card" href={c.url} key={c.id}>
          <div className="ic">
            <Icon name={c.icon || 'star'} />
          </div>
          <h3>{c.title}</h3>
          {c.text && <p>{c.text}</p>}
        </Link>
      ))}
    </div>
  )
}

function TextImage({ b }: { b: B<'textImage'> }) {
  const imgs = (b.images || []).map(asMedia).filter(Boolean)
  return (
    <section>
      <div className={b.imageSide === 'left' ? 'wrap split flip' : 'wrap split'}>
        <div className="dotfield">
          <Intro tag={b.tag} heading={b.heading} />
          {b.body && <RichText data={b.body} className="prose muted" />}
          <Buttons items={b.buttons} />
        </div>
        {imgs.length > 1 ? (
          <div className="mosaic">
            {imgs.slice(0, 6).map((m) => (
              <img key={m!.id} src={mediaUrl(m, 'card')!} alt={m!.alt} loading="lazy" />
            ))}
          </div>
        ) : imgs[0] ? (
          <img className="feature-img" src={mediaUrl(imgs[0], 'large')!} alt={imgs[0].alt} loading="lazy" />
        ) : null}
      </div>
    </section>
  )
}

function CardsGrid({ b }: { b: B<'cardsGrid'> }) {
  return (
    <section className="band">
      <div className="wrap">
        <Intro tag={b.tag} heading={b.heading} intro={b.intro} />
        <div className="services">
          {b.cards?.map((c, i) => {
            const inner = (
              <>
                {b.numbered && <div className="num">{String(i + 1).padStart(2, '0')}</div>}
                <h3>{c.title}</h3>
                {c.text && <p>{c.text}</p>}
              </>
            )
            return c.url ? (
              <Link className="card" href={c.url} key={c.id}>
                {inner}
              </Link>
            ) : (
              <div className="card" key={c.id}>
                {inner}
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
    <section>
      <div className="wrap">
        <Intro tag={b.tag} heading={b.heading} intro={b.intro} />
        <ul className="dotlist">
          {b.items?.map((it) => (
            <li key={it.id}>{it.text}</li>
          ))}
        </ul>
      </div>
    </section>
  )
}

function Callout({ b }: { b: B<'callout'> }) {
  return (
    <section>
      <div className="wrap">
        <div className="member dotfield">
          <div>
            <Intro tag={b.tag} heading={b.heading} />
            {b.text && <p className="on-panel">{b.text}</p>}
          </div>
          <div className="stack-btns">
            <Buttons items={b.buttons} />
          </div>
        </div>
      </div>
    </section>
  )
}

function Certification({ b }: { b: B<'certification'> }) {
  return (
    <>
      <DotBand seed={1} />
      <section className="band">
        <div className="wrap cert">
          {b.badge && <div className="seal">{b.badge}</div>}
          <div>
            {b.heading && <h2 className="h-sm">{b.heading}</h2>}
            {b.text && <p className="muted">{b.text}</p>}
          </div>
        </div>
      </section>
    </>
  )
}

async function EventsList({ b }: { b: B<'eventsList'> }) {
  const payload = await getClient()
  const draft = await isDraft()
  const now = new Date().toISOString()
  const { docs } = await payload.find({
    collection: 'events',
    where: b.showPast ? {} : { or: [{ startDate: { greater_than_equal: now } }, { endDate: { greater_than_equal: now } }] },
    sort: b.showPast ? '-startDate' : 'startDate',
    limit: b.limit || 6,
    depth: 1,
    draft,
    // Visitors see published events only; previews show drafts too.
    overrideAccess: draft,
  })
  return (
    <section>
      <div className="wrap">
        <Intro tag={b.tag} heading={b.heading} intro={b.intro} />
        {docs.length ? (
          <div className="tiles">
            {docs.map((e) => (
              <Link className="tile" href={`/event/${e.slug}`} key={e.id}>
                {mediaUrl(e.image) && <img src={mediaUrl(e.image)!} alt="" loading="lazy" />}
                <div>
                  <div className="date">{formatDate(e.startDate, true)}</div>
                  <h3>{e.title}</h3>
                  {e.location && <p className="muted small">{e.location}</p>}
                  {e.summary && <p className="muted">{e.summary}</p>}
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="empty">There are currently no events scheduled.</div>
        )}
      </div>
    </section>
  )
}

async function NewsList({ b }: { b: B<'newsList'> }) {
  const payload = await getClient()
  const draft = await isDraft()
  // Visitors see published posts only; previews show drafts too.
  const { docs } = await payload.find({ collection: 'posts', sort: '-publishedDate', limit: b.limit || 6, depth: 1, draft, overrideAccess: draft })
  return (
    <section>
      <div className="wrap">
        <Intro tag={b.tag} heading={b.heading} intro={b.intro} />
        {docs.length ? (
          <div className="tiles">
            {docs.map((p) => (
              <Link className="tile" href={`/${p.slug}`} key={p.id}>
                {mediaUrl(p.image) && <img src={mediaUrl(p.image)!} alt="" loading="lazy" />}
                <div>
                  <div className="date">{formatDate(p.publishedDate)}</div>
                  <h3>{p.title}</h3>
                  {p.excerpt && <p className="muted">{p.excerpt}</p>}
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="empty">News posts will appear here soon.</div>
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
    <section>
      <div className="wrap">
        <Intro tag={b.tag} heading={b.heading} intro={b.intro} />
        <div className="albums">
          {docs.map((a) => {
            const cover = a.cover || a.photos?.[0]
            const count = a.photos?.length || 0
            return (
              <Link className="album" href={`/our-gallery/${a.slug}`} key={a.id}>
                {mediaUrl(cover) && <img src={mediaUrl(cover, 'card')!} alt="" loading="lazy" />}
                <div className="album-info">
                  <div className="date">{formatDate(a.date)}</div>
                  <h3>{a.title}</h3>
                  <p className="small">
                    {count} photo{count === 1 ? '' : 's'}
                    {a.source && a.source !== 'manual' ? ` · from ${a.source === 'facebook' ? 'Facebook' : 'Instagram'}` : ''}
                  </p>
                </div>
              </Link>
            )
          })}
        </div>
      </div>
    </section>
  )
}

async function BoardList({ b }: { b: B<'boardList'> }) {
  const payload = await getClient()
  const { docs } = await payload.find({ collection: 'board-members', sort: 'order', limit: 100, depth: 1 })
  return (
    <section>
      <div className="wrap">
        <Intro tag={b.tag} heading={b.heading} intro={b.intro} />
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
                <h3>{m.name}</h3>
                {m.position && <div className="date">{m.position}</div>}
                {m.bio && <p className="muted small pre">{m.bio}</p>}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

function ContactDetails({ b, settings }: { b: B<'contactDetails'>; settings: SiteSetting }) {
  return (
    <section>
      <div className="wrap split top">
        <div>
          <Intro tag={b.tag} heading={b.heading} intro={b.intro} />
          <ul className="contact-list">
            {settings.phones?.map((p) => (
              <li key={p.number}>
                <Icon name="phone" /> <a href={`tel:${p.number.replace(/\s/g, '')}`}>{p.number}</a>
              </li>
            ))}
            {settings.email && (
              <li>
                <Icon name="mail" /> <a href={`mailto:${settings.email}`}>{settings.email}</a>
              </li>
            )}
          </ul>
          <div className="offices">
            {settings.offices?.map((o) => (
              <div className="card" key={o.id}>
                <h3>
                  <Icon name="pin" size={18} /> {o.name}
                </h3>
                <p className="pre">{o.address}</p>
                {o.phone && <p className="small">{o.phone}</p>}
              </div>
            ))}
          </div>
        </div>
        {b.showForm && (
          <div className="card form-card">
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
      <div className="tag">Bank account details</div>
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

// The fees from the old sccnsw.org.au membership page, used until an admin sets them in Site settings.
const defaultLevels: MembershipLevel[] = [
  { name: 'Full', fee: '$10 a year', description: 'Full membership.' },
  { name: 'Student/Retired', fee: '$5 a year', description: 'For full-time students and retired members.' },
  { name: 'Associate', fee: '$10 a year', description: 'For people who share SCC’s objectives but cannot become full members. Associates cannot vote, hold office or chair committees.' },
  { name: 'Organisational', fee: '$30 a year', description: 'For organisations in the nonprofit sector. Membership can be transferred to replacement staff.' },
]

function FormSection({ b, settings }: { b: B<'form'>; settings: SiteSetting }) {
  const levels = settings.membershipLevels?.length
    ? settings.membershipLevels.map((l) => ({ name: l.name, fee: l.fee, description: l.description }))
    : defaultLevels
  const Form = b.form === 'membership' ? () => <MembershipForm levels={levels} /> : b.form === 'donation' ? DonationForm : ContactForm
  return (
    <section>
      <div className="wrap narrow">
        <Intro tag={b.tag} heading={b.heading} intro={b.intro} />
        {b.showBankDetails && <Bank settings={settings} />}
        <div className="card form-card">
          <Form />
        </div>
      </div>
    </section>
  )
}

export async function RenderBlocks({ blocks, settings }: { blocks: Page['layout']; settings: SiteSetting }) {
  if (!blocks?.length) return null
  return (
    <>
      {blocks.map((b, i) => {
        const key = b.id || i
        switch (b.blockType) {
          case 'hero3d':
            return <Hero key={key} b={b} />
          case 'actionCards':
            return <ActionCards key={key} b={b} afterHero={blocks[i - 1]?.blockType === 'hero3d'} />
          case 'textImage':
            return <TextImage key={key} b={b} />
          case 'cardsGrid':
            return <CardsGrid key={key} b={b} />
          case 'list':
            return <List key={key} b={b} />
          case 'callout':
            return <Callout key={key} b={b} />
          case 'certification':
            return <Certification key={key} b={b} />
          case 'richText':
            return (
              <section key={key}>
                <div className="wrap narrow">
                  <RichText data={b.content} className="prose" />
                </div>
              </section>
            )
          case 'eventsList':
            return <EventsList key={key} b={b} />
          case 'newsList':
            return <NewsList key={key} b={b} />
          case 'galleryList':
            return <GalleryList key={key} b={b} />
          case 'boardList':
            return <BoardList key={key} b={b} />
          case 'contactDetails':
            return <ContactDetails key={key} b={b} settings={settings} />
          case 'form':
            return <FormSection key={key} b={b} settings={settings} />
          case 'buttons':
            return (
              <div className="wrap" key={key}>
                <Buttons items={b.buttons} />
              </div>
            )
          default:
            return null
        }
      })}
    </>
  )
}
