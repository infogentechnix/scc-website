'use client'

import { useActionState, useEffect, useRef } from 'react'
import { submitContact, submitDonation, submitMembership, type FormState } from '@/app/(frontend)/actions'

type Action = (s: FormState, fd: FormData) => Promise<FormState>

type TurnstileApi = { render: (el: HTMLElement, opts: { sitekey: string; theme?: string }) => string; reset: (id?: string) => void }
declare global {
  interface Window {
    turnstile?: TurnstileApi
  }
}

const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY
let turnstileScript: Promise<void> | null = null
const loadTurnstile = () => {
  turnstileScript ??= new Promise((resolve, reject) => {
    const s = document.createElement('script')
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
    s.async = true
    s.onload = () => resolve()
    s.onerror = () => reject(new Error('Turnstile did not load'))
    document.head.appendChild(s)
  })
  return turnstileScript
}

/** Cloudflare's "verify you are human" box. Shows only once a site key is set in Vercel. */
function Turnstile({ resetKey }: { resetKey: unknown }) {
  const box = useRef<HTMLDivElement>(null)
  const id = useRef<string | null>(null)
  useEffect(() => {
    if (!turnstileSiteKey || !box.current || id.current) return
    let cancelled = false
    loadTurnstile()
      .then(() => {
        if (!cancelled && box.current && window.turnstile && !id.current)
          id.current = window.turnstile.render(box.current, { sitekey: turnstileSiteKey, theme: 'dark' })
      })
      .catch((e) => console.error(e))
    return () => {
      cancelled = true
    }
  }, [])
  useEffect(() => {
    if (id.current && resetKey) window.turnstile?.reset(id.current)
  }, [resetKey])
  if (!turnstileSiteKey) return null
  return <div className="turnstile wide" ref={box} />
}

function Shell({ action, children, submit }: { action: Action; children: React.ReactNode; submit: string }) {
  const [state, formAction, pending] = useActionState(action, null)
  const ref = useRef<HTMLFormElement>(null)
  useEffect(() => {
    if (state?.ok) ref.current?.reset()
  }, [state])
  return (
    <form ref={ref} action={formAction} className="form" noValidate={false}>
      {/* People never see or fill this in; bots usually do. */}
      <div className="hp" aria-hidden="true">
        <label>
          Website <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      {children}
      <Turnstile resetKey={state} />
      <div className="form-foot">
        <button className="btn solid" type="submit" disabled={pending}>
          {pending ? 'Sending…' : submit}
        </button>
        <p role="status" className={state ? (state.ok ? 'msg ok' : 'msg err') : 'msg'}>
          {state?.message}
        </p>
      </div>
    </form>
  )
}

const F = ({ label, name, type = 'text', required, wide, ...rest }: { label: string; name: string; type?: string; required?: boolean; wide?: boolean } & React.InputHTMLAttributes<HTMLInputElement>) => (
  <label className={wide ? 'field wide' : 'field'}>
    <span>
      {label}
      {required && <em aria-hidden="true"> *</em>}
    </span>
    <input name={name} type={type} required={required} {...rest} />
  </label>
)

const Choice = ({ legend, name, options, multiple }: { legend: string; name: string; options: string[]; multiple?: boolean }) => (
  <fieldset className="choices wide">
    <legend>{legend}</legend>
    <div>
      {options.map((o) => (
        <label key={o} className="chip">
          <input type={multiple ? 'checkbox' : 'radio'} name={name} value={o} />
          <span>{o}</span>
        </label>
      ))}
    </div>
  </fieldset>
)

export function ContactForm() {
  return (
    <Shell action={submitContact} submit="Send message">
      <div className="grid2">
        <F label="Your name" name="name" required autoComplete="name" />
        <F label="Email" name="email" type="email" required autoComplete="email" />
        <F label="Phone" name="phone" type="tel" autoComplete="tel" />
        <F label="Subject" name="subject" />
        <label className="field wide">
          <span>
            Message<em aria-hidden="true"> *</em>
          </span>
          <textarea name="message" rows={6} required />
        </label>
      </div>
    </Shell>
  )
}

export function DonationForm() {
  return (
    <Shell action={submitDonation} submit="Send donation details">
      <div className="grid2">
        <F label="Your name" name="name" required autoComplete="name" />
        <F label="Email" name="email" type="email" required autoComplete="email" />
        <F label="Phone" name="phone" type="tel" autoComplete="tel" />
        <F label="Amount donated" name="amount" inputMode="decimal" placeholder="$" />
        <F label="Upload donation receipt (picture or PDF, up to 5 MB)" name="receipt" type="file" accept="image/*,application/pdf" wide />
        <label className="field wide">
          <span>Message</span>
          <textarea name="message" rows={3} />
        </label>
      </div>
    </Shell>
  )
}

export type MembershipLevel = { name: string; fee: string; description?: string | null }

export function MembershipForm({ levels }: { levels: MembershipLevel[] }) {
  return (
    <Shell action={submitMembership} submit="Submit application">
      <div className="grid2">
        <Choice legend="Application type" name="applicationType" options={['New membership', 'Renewal']} />
        <h3 className="wide">Member contact information</h3>
        <Choice legend="Title" name="title" options={['Mr', 'Ms', 'Mrs', 'Miss', 'Dr']} />
        <F label="Full name" name="fullName" required autoComplete="name" wide />
        <F label="Address line 1" name="address1" autoComplete="address-line1" />
        <F label="Address line 2" name="address2" autoComplete="address-line2" />
        <F label="Town or city" name="townCity" autoComplete="address-level2" />
        <F label="Postcode" name="postcode" autoComplete="postal-code" inputMode="numeric" />
        <F label="Primary phone" name="primaryPhone" type="tel" autoComplete="tel" />
        <F label="Work phone" name="workPhone" type="tel" />
        <F label="Mobile phone" name="mobilePhone" type="tel" />
        <F label="Email" name="email" type="email" required autoComplete="email" />
        <h3 className="wide">Membership type and payment</h3>
        <fieldset className="choices wide levels">
          <legend>Membership type</legend>
          <div>
            {levels.map((l) => (
              <label key={l.name} className="chip level">
                <input type="radio" name="membershipLevel" value={l.name} />
                <span>
                  <strong>{l.name}</strong> · {l.fee}
                  {l.description && <small>{l.description}</small>}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <F label="Payment receipt (picture or PDF, up to 5 MB)" name="receipt" type="file" accept="image/*,application/pdf" wide />
        <h3 className="wide">Member information</h3>
        <Choice legend="Ethnicity, cultural or diaspora background" name="background" options={['Oceania (ATSI)', 'African', 'Asian', 'Caribbean', 'Latin American', 'Other']} />
        <F label="Country of origin" name="countryOfOrigin" />
        <F label="First language" name="firstLanguage" />
        <F label="Affiliations" name="affiliations" />
        <F label="Job or profession" name="job" />
        <Choice
          legend="Areas of interest"
          name="interests"
          multiple
          options={['Activism', 'Arts', 'Culture', 'Environment', 'Entertainment', 'Governance', 'Health', 'Human rights', 'Peace', 'Politics', 'Reconciliation', 'Settlement', 'Social Justice', 'Spirituality', 'Sports', 'Treaty', 'Other']}
        />
        <Choice
          legend="Areas of contribution"
          name="contributions"
          multiple
          options={['Advocacy', 'Governance', 'CSR', 'Accounting/Finance', 'Employment', 'Grants', 'Legal', 'Media', 'Research', 'Technology', 'Treaty', 'Other']}
        />
        <p className="wide muted small">
          Photographs of SCC members may be used in SCC communications, including the newsletter and website. Group photographs taken at SCC events may be used without identifying individual members. For individual photographs, please choose:
        </p>
        <Choice
          legend="Permission to use photographs"
          name="photoPermission"
          options={[
            'SCC has my permission to use and identify photographs of me.',
            'SCC does not have permission to use and identify photographs of me.',
            'SCC must contact me before using any identified photographs of me.',
          ]}
        />
      </div>
    </Shell>
  )
}
