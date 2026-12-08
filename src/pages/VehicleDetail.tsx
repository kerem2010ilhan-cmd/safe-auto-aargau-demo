import { useEffect } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { motion } from 'framer-motion'
import { ArrowLeft, ArrowRight, Check, Info, Phone } from 'lucide-react'
import { getVehicle, vehicles } from '../data/vehicles'
import { BUSINESS } from '../config/site'
import { formatChf, formatKm } from '../lib/format'
import { useInquiry } from '../lib/inquiry'
import { Button, ButtonLink, DemoBadge } from '../components/ui'
import { VehicleImage } from '../components/VehicleImage'
import { VehicleCard } from '../components/VehicleCard'
import { NotFound } from './NotFound'

export function VehicleDetail() {
  const { id = '' } = useParams()
  const v = getVehicle(id)
  const navigate = useNavigate()
  const { setInterest } = useInquiry()

  useEffect(() => {
    document.title = v ? `${v.name}${v.isDemo ? ' (Beispiel)' : ''} · ${BUSINESS.name}` : `Fahrzeug nicht gefunden · ${BUSINESS.name}`
  }, [v])

  if (!v) return <NotFound title="Fahrzeug nicht gefunden" text="Dieses Fahrzeug ist nicht (mehr) verfügbar." />

  const inquire = (label: string) => { setInterest(label); navigate('/#kontakt') }
  const label = (x: typeof v) => `${x.name} (${x.year})${x.isDemo ? ' – Beispielfahrzeug' : ''}`
  const others = vehicles.filter(x => x.id !== v.id && (x.bodyType === v.bodyType || x.fuel === v.fuel)).slice(0, 3)

  const specs: [string, string][] = [
    ['Jahrgang', String(v.year)],
    ['Kilometerstand', formatKm(v.mileageKm)],
    ['Treibstoff', v.fuel],
    ['Getriebe', v.transmission],
    ['Leistung', `${v.powerPs} PS`],
    ['Antrieb', v.drive],
    ['Karosserie', v.bodyType],
    ['Farbe', v.colorName],
    ['Sitzplätze', String(v.seats)],
    ['Türen', String(v.doors)],
  ]

  return (
    <article className="bg-ink pb-28 pt-28 md:pt-36">
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        <Link to="/#fahrzeuge" className="inline-flex items-center gap-2 text-sm text-mist transition-colors hover:text-chalk">
          <ArrowLeft className="size-4" aria-hidden /> Alle Fahrzeuge
        </Link>

        {v.isDemo && (
          <div role="note" className="mt-8 flex gap-3 rounded-xl border border-amber-300/25 bg-amber-300/[0.06] p-4 text-sm text-amber-100/90">
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
            <p><strong className="font-semibold">Fiktives Beispielfahrzeug.</strong> Dieses Fahrzeug, der Preis und alle Angaben sind frei erfunden und dienen nur zur Demonstration. Es wird nicht von {BUSINESS.name} angeboten.</p>
          </div>
        )}

        <div className="mt-10 grid gap-12 lg:grid-cols-[1.35fr_1fr] lg:gap-16">
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1, ease: [0.2, 0.7, 0.1, 1] }}
            className="grain relative aspect-[16/10] overflow-hidden rounded-3xl border border-white/[0.07] bg-[radial-gradient(80%_70%_at_50%_25%,#30353c,#0f1013)]"
          >
            <div aria-hidden className="absolute inset-x-0 bottom-[14%] h-px bg-gradient-to-r from-transparent via-white/15 to-transparent" />
            <VehicleImage v={v} eager className="absolute inset-x-[5%] bottom-[10%] w-[90%]" />
            {v.isDemo && <DemoBadge className="absolute left-5 top-5" />}
            {!v.images?.length && <p className="absolute bottom-4 right-5 text-[11px] text-mist">Illustration, kein Foto</p>}
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, delay: 0.1, ease: [0.2, 0.7, 0.1, 1] }}>
            <p className="eyebrow">{v.bodyType} · {v.year}</p>
            <h1 className="display mt-4 text-[clamp(2.4rem,5vw,4.4rem)] text-chalk">{v.name}</h1>
            <p className="mt-8 text-[11px] uppercase tracking-[0.2em] text-mist">{v.isDemo ? 'Beispielpreis' : 'Preis'}</p>
            <p className="font-display text-4xl font-semibold tracking-tight text-chalk">{formatChf(v.priceChf)}</p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Button onClick={() => inquire(label(v))}>Fahrzeug anfragen <ArrowRight className="size-4" aria-hidden /></Button>
              <ButtonLink to={BUSINESS.phoneHref} variant="ghost"><Phone className="size-4" aria-hidden /> {BUSINESS.phoneDisplay}</ButtonLink>
            </div>

            <dl className="mt-10 grid grid-cols-2 border-t border-white/[0.07]">
              {specs.map(([k, val]) => (
                <div key={k} className="border-b border-white/[0.07] py-4 pr-4">
                  <dt className="text-[11px] uppercase tracking-[0.18em] text-mist">{k}</dt>
                  <dd className="mt-1 text-chalk">{val}</dd>
                </div>
              ))}
            </dl>
          </motion.div>
        </div>

        <div className="mt-20 grid gap-12 border-t border-white/[0.07] pt-14 lg:grid-cols-2">
          <div>
            <h2 className="font-display text-2xl font-semibold tracking-tight text-chalk">Beschreibung</h2>
            <p className="mt-4 max-w-xl text-silver">{v.description}</p>
          </div>
          <div>
            <h2 className="font-display text-2xl font-semibold tracking-tight text-chalk">Ausstattung</h2>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {v.features.map(f => (
                <li key={f} className="flex items-start gap-3 text-silver"><Check className="mt-1 size-4 shrink-0 text-chalk" aria-hidden />{f}</li>
              ))}
            </ul>
          </div>
        </div>

        {others.length > 0 && (
          <div className="mt-24">
            <h2 className="display text-3xl text-chalk md:text-5xl">Weitere Fahrzeuge</h2>
            <div className="mt-10 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {others.map(o => <VehicleCard key={o.id} v={o} onInquire={x => inquire(label(x))} />)}
            </div>
          </div>
        )}
      </div>
    </article>
  )
}
