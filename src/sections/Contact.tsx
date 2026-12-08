import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, ArrowUpRight, CheckCircle2, MapPin, Phone, PhoneCall } from 'lucide-react'
import { BUSINESS, FORM_ENDPOINT } from '../config/site'
import { useInquiry } from '../lib/inquiry'
import { Button, Reveal, RevealHeading } from '../components/ui'

type Fields = 'name' | 'email' | 'phone' | 'vehicle' | 'message'
type Errors = Partial<Record<Fields, string>>
type Status = { kind: 'idle' } | { kind: 'sending' } | { kind: 'sent' } | { kind: 'offline' } | { kind: 'error' }

const validate = (d: Record<Fields, string>): Errors => {
  const e: Errors = {}
  if (d.name.trim().length < 2) e.name = 'Bitte geben Sie Ihren Namen an.'
  if (!d.email.trim() && !d.phone.trim()) {
    e.email = 'Bitte geben Sie eine E-Mail-Adresse oder eine Telefonnummer an.'
  }
  if (d.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email.trim())) e.email = 'Bitte prüfen Sie die E-Mail-Adresse.'
  if (d.phone.trim() && !/^[+\d][\d\s()/-]{6,}$/.test(d.phone.trim())) e.phone = 'Bitte prüfen Sie die Telefonnummer.'
  if (d.message.trim().length < 5) e.message = 'Bitte schreiben Sie uns kurz Ihr Anliegen.'
  return e
}

function Field({ id, label, error, optional, children }: { id: string; label: string; error?: string; optional?: boolean; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="field-label">
        {label} {optional && <span className="normal-case tracking-normal text-mist/60">(optional)</span>}
      </label>
      {children}
      <AnimatePresence>
        {error && (
          <motion.p id={`${id}-err`} initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-2 text-[13px] text-[#f08a8a]">
            {error}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  )
}

export function Contact() {
  const { interest, setInterest } = useInquiry()
  const [data, setData] = useState<Record<Fields, string>>({ name: '', email: '', phone: '', vehicle: '', message: '' })
  const [errors, setErrors] = useState<Errors>({})
  const [status, setStatus] = useState<Status>({ kind: 'idle' })
  const [touched, setTouched] = useState(false)
  const vehicleRef = useRef<HTMLInputElement>(null)
  const formRef = useRef<HTMLFormElement>(null)
  const statusRef = useRef<HTMLDivElement>(null)

  // Pre-fill "vehicle of interest" when a visitor clicks "Anfragen" on a listing
  useEffect(() => {
    if (!interest) return
    setData(d => ({ ...d, vehicle: interest }))
    setInterest('')
    vehicleRef.current?.animate([{ borderColor: '#c8102e' }, { borderColor: 'rgba(255,255,255,.16)' }], { duration: 1600 })
  }, [interest, setInterest])

  // Functional update so simultaneous changes (e.g. browser autofill) don't overwrite each other
  const set = (k: Fields) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const value = e.target.value
    setData(d => ({ ...d, [k]: value }))
  }
  useEffect(() => { if (touched) setErrors(validate(data)) }, [data, touched])

  // Move focus to the result message so screen-reader and keyboard users hear it
  useEffect(() => {
    if (status.kind === 'offline' || status.kind === 'sent' || status.kind === 'error') statusRef.current?.focus()
  }, [status])

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setTouched(true)
    const errs = validate(data)
    setErrors(errs)
    const first = Object.keys(errs)[0]
    if (first) { document.getElementById(`f-${first}`)?.focus(); return }
    if ((formRef.current?.elements.namedItem('website') as HTMLInputElement | null)?.value) return // honeypot

    if (!FORM_ENDPOINT) { setStatus({ kind: 'offline' }); return }
    setStatus({ kind: 'sending' })
    try {
      const res = await fetch(FORM_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(data) })
      if (!res.ok) throw new Error(String(res.status))
      setStatus({ kind: 'sent' })
      setData({ name: '', email: '', phone: '', vehicle: '', message: '' })
      setTouched(false)
    } catch {
      setStatus({ kind: 'error' })
    }
  }

  const inv = (k: Fields) => ({ 'aria-invalid': errors[k] ? true : undefined, 'aria-describedby': errors[k] ? `f-${k}-err` : undefined })

  return (
    <section id="kontakt" aria-labelledby="kontakt-title" className="relative bg-ink py-28 md:py-40">
      <div className="mx-auto grid max-w-[1440px] gap-16 px-5 sm:px-8 lg:grid-cols-[1fr_1.1fr] lg:gap-24 lg:px-12">
        <div>
          <Reveal><p className="eyebrow mb-6">Kontakt</p></Reveal>
          <RevealHeading id="kontakt-title" text="Sprechen wir über Ihr nächstes Fahrzeug." className="display max-w-[14ch] text-[clamp(2.4rem,5.4vw,5.2rem)] text-chalk" />

          <Reveal delay={0.1}>
            <a href={BUSINESS.phoneHref} className="group mt-12 flex items-center gap-5">
              <span className="grid size-16 shrink-0 place-items-center rounded-full bg-chalk text-ink transition-transform duration-500 group-hover:scale-105">
                <PhoneCall className="size-6" aria-hidden />
              </span>
              <span>
                <span className="block text-[11px] uppercase tracking-[0.2em] text-mist">Direkt anrufen</span>
                <span className="text-metal font-display text-[clamp(2rem,4vw,3.2rem)] font-bold tracking-tight" style={{ fontStretch: '110%' }}>{BUSINESS.phoneDisplay}</span>
              </span>
            </a>
          </Reveal>

          <Reveal delay={0.15}>
            <div className="mt-12 grid gap-6 border-t border-white/[0.07] pt-8 sm:grid-cols-2">
              <address className="not-italic">
                <p className="flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-mist"><MapPin className="size-3.5" aria-hidden /> Adresse</p>
                <p className="mt-3 text-silver">{BUSINESS.name}<br />{BUSINESS.street}<br />{BUSINESS.zip} {BUSINESS.city}<br />{BUSINESS.country}</p>
              </address>
              <div>
                <p className="flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-mist"><Phone className="size-3.5" aria-hidden /> Telefon</p>
                <p className="mt-3"><a href={BUSINESS.phoneHref} className="text-silver hover:text-chalk">{BUSINESS.phoneDisplay}</a></p>
                <a href={BUSINESS.mapsUrl} target="_blank" rel="noopener noreferrer" className="mt-5 inline-flex items-center gap-1.5 text-sm text-chalk underline-offset-4 hover:underline">
                  Route planen <ArrowUpRight className="size-3.5" aria-hidden /><span className="sr-only">(öffnet Google Maps in neuem Tab)</span>
                </a>
              </div>
            </div>
          </Reveal>
        </div>

        <Reveal delay={0.1}>
          <form ref={formRef} onSubmit={onSubmit} noValidate className="rounded-3xl border border-white/[0.07] bg-graphite/50 p-6 sm:p-10">
            <div className="grid gap-x-8 sm:grid-cols-2">
              <Field id="f-name" label="Name" error={errors.name}>
                <input id="f-name" className="field-input" autoComplete="name" value={data.name} onChange={set('name')} {...inv('name')} />
              </Field>
              <Field id="f-phone" label="Telefon" error={errors.phone}>
                <input id="f-phone" type="tel" inputMode="tel" className="field-input" autoComplete="tel" placeholder="076 123 45 67" value={data.phone} onChange={set('phone')} {...inv('phone')} />
              </Field>
              <Field id="f-email" label="E-Mail" error={errors.email}>
                <input id="f-email" type="email" className="field-input" autoComplete="email" value={data.email} onChange={set('email')} {...inv('email')} />
              </Field>
              <Field id="f-vehicle" label="Fahrzeug von Interesse" optional>
                <input ref={vehicleRef} id="f-vehicle" className="field-input" placeholder="z. B. Kombi, Automat" value={data.vehicle} onChange={set('vehicle')} />
              </Field>
            </div>
            <Field id="f-message" label="Nachricht" error={errors.message}>
              <textarea id="f-message" rows={4} className="field-input resize-y" placeholder="Wie können wir helfen?" value={data.message} onChange={set('message')} {...inv('message')} />
            </Field>
            <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
              <label htmlFor="f-website">Website</label><input id="f-website" name="website" tabIndex={-1} autoComplete="off" />
            </div>

            <p className="mt-6 text-[13px] text-mist">Telefon oder E-Mail genügt. Ihre Angaben werden nur zur Beantwortung Ihrer Anfrage verwendet (<Link to="/datenschutz" className="underline underline-offset-4 hover:text-chalk">Datenschutz</Link>).</p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Button type="submit" disabled={status.kind === 'sending'}>
                {status.kind === 'sending' ? 'Wird gesendet …' : 'Anfrage senden'} <ArrowRight className="size-4" aria-hidden />
              </Button>
            </div>

            <div ref={statusRef} tabIndex={-1} role="status" aria-live="polite" className="outline-none">
              <AnimatePresence mode="wait">
                {status.kind === 'offline' && (
                  <motion.div key="off" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-6 rounded-xl border border-amber-300/25 bg-amber-300/[0.06] p-5 text-sm text-amber-100/90">
                    <p className="font-semibold">Online-Versand noch nicht eingerichtet.</p>
                    <p className="mt-1">Ihre Angaben sind vollständig, wurden aber <strong>nicht</strong> übermittelt. Bitte rufen Sie uns direkt an:</p>
                    <a href={BUSINESS.phoneHref} className="mt-3 inline-flex items-center gap-2 rounded-full bg-chalk px-4 py-2 font-medium text-ink"><Phone className="size-4" aria-hidden /> {BUSINESS.phoneDisplay}</a>
                  </motion.div>
                )}
                {status.kind === 'sent' && (
                  <motion.p key="ok" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-6 flex items-center gap-2 text-chalk">
                    <CheckCircle2 className="size-5 text-emerald-400" aria-hidden /> Vielen Dank. Ihre Anfrage ist eingegangen.
                  </motion.p>
                )}
                {status.kind === 'error' && (
                  <motion.p key="err" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-6 text-[#f08a8a]">
                    Das Senden hat nicht funktioniert. Bitte rufen Sie uns an: <a href={BUSINESS.phoneHref} className="underline">{BUSINESS.phoneDisplay}</a>
                  </motion.p>
                )}
              </AnimatePresence>
            </div>
          </form>
        </Reveal>
      </div>
    </section>
  )
}
