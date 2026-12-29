'use client'
import { Button, SelectInput, TextInput, toast } from '@payloadcms/ui'
import { useEffect, useMemo, useState } from 'react'
import { ART, CARD, LOGO, NAVY, layoutFront, loadFonts, makePdf, type CardDetails, type CardFonts } from '@/lib/businessCard'

type Member = { id: string; name: string; position: string }
type Props = { members: Member[]; initialMember?: string; email: string; phone: string; offices: { name: string; address: string }[] }

const SOMEONE_ELSE = 'new'
const NO_OFFICE = 'none'
const valueOf = (option: unknown) => String((option as { value?: unknown } | null)?.value ?? '')
const sheet = { width: CARD.w + CARD.bleed * 2, height: CARD.h + CARD.bleed * 2 }

export function CardMaker({ members, initialMember, email, phone, offices }: Props) {
  // Contact details start again with each person, so one person's number can't end up on the next card
  const startFor = (id: string) => {
    const member = members.find((m) => m.id === id)
    return { name: member?.name || '', position: member?.position || '', phone, email, website: 'sccnsw.org.au' }
  }
  const first = members.some((m) => m.id === initialMember) ? initialMember! : SOMEONE_ELSE
  const [who, setWho] = useState(first)
  const [details, setDetails] = useState(() => startFor(first))
  const [office, setOffice] = useState(offices.length ? '0' : NO_OFFICE)
  const [fonts, setFonts] = useState<CardFonts>()
  const [failed, setFailed] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    loadFonts().then(setFonts, () => setFailed(true))
  }, [])

  const front = useMemo(() => {
    const card: CardDetails = { ...details, address: offices[Number(office)]?.address || '' }
    return fonts && layoutFront(card, fonts)
  }, [details, office, offices, fonts])

  const field = (key: keyof typeof details, label: string, description?: string) => (
    <TextInput
      path={key}
      label={label}
      value={details[key]}
      onChange={(e: React.ChangeEvent<HTMLInputElement>) => setDetails({ ...details, [key]: e.target.value })}
      Description={description ? <div className="field-description">{description}</div> : undefined}
    />
  )

  const download = async () => {
    if (!front) return
    setBusy(true)
    try {
      const name = details.name.trim()
      const url = URL.createObjectURL(new Blob([(await makePdf(name, front)) as BlobPart], { type: 'application/pdf' }))
      const link = document.createElement('a')
      link.href = url
      link.download = `SCC business card - ${name.replace(/[\\/:*?"<>|]/g, '')}.pdf`
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 60_000)
    } catch (e) {
      console.error(e)
      toast.error('The PDF could not be made. Check your connection and try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="card-maker__columns">
      <div className="card-maker__form">
        <SelectInput
          path="member"
          name="member"
          label="Board member"
          isClearable={false}
          value={who}
          options={[...members.map((m) => ({ label: m.name, value: m.id })), { label: 'Someone not on the website yet', value: SOMEONE_ELSE }]}
          onChange={(option) => {
            setWho(valueOf(option))
            setDetails(startFor(valueOf(option)))
          }}
        />
        {field('name', 'Name')}
        {field('position', 'Role')}
        {field('phone', 'Phone', 'Starts with SCC’s own number and email. Type over them for a personal one.')}
        {field('email', 'Email')}
        {field('website', 'Website')}
        <SelectInput
          path="office"
          name="office"
          label="Office address"
          isClearable={false}
          value={office}
          options={[...offices.map((o, i) => ({ label: o.name, value: String(i) })), { label: 'No address', value: NO_OFFICE }]}
          onChange={(option) => setOffice(valueOf(option))}
        />
        <p className="card-maker__note">Changes here only affect the card. They aren’t saved or shown on the website.</p>
      </div>

      <div className="card-maker__result">
        <Card label="Front of the card" art={ART.front} background="#fff">
          {front?.words.map(({ d, colour }, i) => <path key={i} d={d} fill={colour} />)}
        </Card>
        <Card label="Back of the card" art={ART.back} background={NAVY}>
          <image href={LOGO.src} x={(sheet.width - LOGO.size) / 2} y={(sheet.height - LOGO.size) / 2} width={LOGO.size} height={LOGO.size} />
        </Card>
        <div role="status">
          {failed && <p className="card-maker__problem">The card could not be loaded. Refresh the page to try again.</p>}
          {front?.problems.map((p) => <p className="card-maker__problem" key={p}>{p}</p>)}
        </div>
        <Button onClick={download} disabled={!front || busy || !details.name.trim() || front.problems.length > 0}>
          {busy ? 'Making the PDF…' : 'Download print PDF'}
        </Button>
        <p className="card-maker__note">
          {CARD.w} × {CARD.h} mm, front and back, with {CARD.bleed} mm bleed for the print shop to trim.
        </p>
      </div>
    </div>
  )
}

function Card({ label, art, background, children }: { label: string; art: string; background: string; children: React.ReactNode }) {
  return (
    <svg className="card-maker__card" role="img" aria-label={label} style={{ background }} viewBox={`${CARD.bleed} ${CARD.bleed} ${CARD.w} ${CARD.h}`}>
      <image href={art} {...sheet} />
      {children}
    </svg>
  )
}
