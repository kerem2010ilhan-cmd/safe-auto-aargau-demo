import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Info, Search, SlidersHorizontal, X } from 'lucide-react'
import { hasDemoVehicles, vehicles, type BodyType, type Fuel, type Transmission, type Vehicle } from '../data/vehicles'
import { formatChf } from '../lib/format'
import { useInquiry } from '../lib/inquiry'
import { VehicleCard } from '../components/VehicleCard'
import { RevealHeading, Reveal } from '../components/ui'
import { scrollToId } from '../components/HashLink'

const FUELS: Fuel[] = ['Benzin', 'Diesel', 'Hybrid', 'Elektro']
const BODIES: BodyType[] = ['Limousine', 'SUV', 'Kombi', 'Coupé', 'Kompakt']
const SORTS = {
  neu: { label: 'Neueste zuerst', fn: (a: Vehicle, b: Vehicle) => b.year - a.year },
  preisAuf: { label: 'Preis aufsteigend', fn: (a: Vehicle, b: Vehicle) => a.priceChf - b.priceChf },
  preisAb: { label: 'Preis absteigend', fn: (a: Vehicle, b: Vehicle) => b.priceChf - a.priceChf },
  km: { label: 'Kilometer aufsteigend', fn: (a: Vehicle, b: Vehicle) => a.mileageKm - b.mileageKm },
} as const
type SortKey = keyof typeof SORTS

const priceCeil = Math.ceil(Math.max(...vehicles.map(v => v.priceChf)) / 1000) * 1000
const priceFloor = Math.floor(Math.min(...vehicles.map(v => v.priceChf)) / 1000) * 1000

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`h-10 rounded-full border px-4 text-sm transition-colors duration-300 ${active ? 'border-chalk bg-chalk text-ink' : 'border-white/12 text-silver hover:border-white/40 hover:text-chalk'}`}
    >
      {children}
    </button>
  )
}

export function Showroom() {
  const { setInterest } = useInquiry()
  const [q, setQ] = useState('')
  const [fuels, setFuels] = useState<Fuel[]>([])
  const [bodies, setBodies] = useState<BodyType[]>([])
  const [trans, setTrans] = useState<Transmission | ''>('')
  const [maxPrice, setMaxPrice] = useState(priceCeil)
  const [sort, setSort] = useState<SortKey>('neu')
  const [showFilters, setShowFilters] = useState(false)

  const toggle = <T,>(list: T[], item: T, set: (l: T[]) => void) => set(list.includes(item) ? list.filter(x => x !== item) : [...list, item])

  const results = useMemo(() => {
    const term = q.trim().toLowerCase()
    return vehicles
      .filter(v => !term || [v.name, v.bodyType, v.fuel, v.transmission, v.colorName, String(v.year)].join(' ').toLowerCase().includes(term))
      .filter(v => !fuels.length || fuels.includes(v.fuel))
      .filter(v => !bodies.length || bodies.includes(v.bodyType))
      .filter(v => !trans || v.transmission === trans)
      .filter(v => v.priceChf <= maxPrice)
      .sort(SORTS[sort].fn)
  }, [q, fuels, bodies, trans, maxPrice, sort])

  const activeCount = fuels.length + bodies.length + (trans ? 1 : 0) + (maxPrice < priceCeil ? 1 : 0) + (q ? 1 : 0)
  const reset = () => { setQ(''); setFuels([]); setBodies([]); setTrans(''); setMaxPrice(priceCeil) }

  const inquire = (v: Vehicle) => {
    setInterest(`${v.name} (${v.year})${v.isDemo ? ' – Beispielfahrzeug' : ''}`)
    history.replaceState(null, '', '#kontakt')
    scrollToId('kontakt')
  }

  return (
    <section id="fahrzeuge" aria-labelledby="showroom-title" className="relative bg-ink py-28 md:py-40">
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        <div className="grid gap-8 md:grid-cols-[1fr_auto] md:items-end">
          <div>
            <Reveal><p className="eyebrow mb-6">Showroom</p></Reveal>
            <RevealHeading id="showroom-title" text="Fahrzeuge entdecken." className="display text-[clamp(2.6rem,7vw,6.5rem)] text-chalk" />
          </div>
          <Reveal delay={0.1}><p className="max-w-sm text-silver">Suchen, filtern und vergleichen. Jedes Fahrzeug mit allen wichtigen Angaben auf einen Blick.</p></Reveal>
        </div>

        {hasDemoVehicles && (
          <Reveal>
            <div role="note" className="mt-10 flex gap-3 rounded-xl border border-amber-300/25 bg-amber-300/[0.06] p-4 text-sm text-amber-100/90">
              <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
              <p><strong className="font-semibold">Demonstration:</strong> Alle hier gezeigten Fahrzeuge, Preise und Angaben sind frei erfunden und dienen nur zur Veranschaulichung. Sie sind kein Angebot von Safe Auto Aargau. Abbildungen sind Illustrationen, keine Fotos.</p>
            </div>
          </Reveal>
        )}

        {/* ---------- Toolbar ---------- */}
        <div className="sticky top-18 z-20 -mx-5 mt-10 border-y border-white/[0.07] bg-ink/85 px-5 py-4 backdrop-blur-xl sm:-mx-8 sm:px-8 lg:static lg:mx-0 lg:rounded-2xl lg:border lg:bg-graphite/40 lg:px-6">
          <div className="flex flex-wrap items-center gap-3">
            <label className="relative min-w-0 flex-1 basis-56">
              <span className="sr-only">Fahrzeuge durchsuchen</span>
              <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-mist" aria-hidden />
              <input
                type="search"
                value={q}
                onChange={e => setQ(e.target.value)}
                placeholder="Suchen: Modell, Farbe, Treibstoff …"
                className="h-11 w-full rounded-full border border-white/12 bg-transparent pl-11 pr-4 text-[15px] text-chalk outline-none transition-colors placeholder:text-mist/70 focus:border-white/40"
              />
            </label>
            <label className="relative">
              <span className="sr-only">Sortieren</span>
              <select
                value={sort}
                onChange={e => setSort(e.target.value as SortKey)}
                className="h-11 cursor-pointer appearance-none rounded-full border border-white/12 bg-ink pl-4 pr-10 text-sm text-chalk outline-none focus:border-white/40"
              >
                {Object.entries(SORTS).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}
              </select>
              <svg aria-hidden className="pointer-events-none absolute right-4 top-1/2 size-3 -translate-y-1/2 text-mist" viewBox="0 0 12 8"><path d="M1 1l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>
            </label>
            <button
              type="button"
              onClick={() => setShowFilters(s => !s)}
              aria-expanded={showFilters}
              aria-controls="filter-panel"
              className={`inline-flex h-11 items-center gap-2 rounded-full border px-4 text-sm transition-colors ${showFilters ? 'border-white/50 text-chalk' : 'border-white/12 text-silver hover:border-white/40'}`}
            >
              <SlidersHorizontal className="size-4" aria-hidden /> Filter
              {activeCount > 0 && <span className="grid size-5 place-items-center rounded-full bg-signal text-[11px] font-semibold text-white">{activeCount}</span>}
            </button>
          </div>

          <AnimatePresence initial={false}>
            {showFilters && (
              <motion.div
                id="filter-panel"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.45, ease: [0.2, 0.7, 0.1, 1] }}
                className="overflow-hidden"
              >
                <div className="grid gap-6 pt-6 lg:grid-cols-[1.3fr_1.2fr_0.8fr_1fr]">
                  <fieldset>
                    <legend className="mb-3 text-[11px] uppercase tracking-[0.2em] text-mist">Karosserie</legend>
                    <div className="flex flex-wrap gap-2">{BODIES.map(b => <Chip key={b} active={bodies.includes(b)} onClick={() => toggle(bodies, b, setBodies)}>{b}</Chip>)}</div>
                  </fieldset>
                  <fieldset>
                    <legend className="mb-3 text-[11px] uppercase tracking-[0.2em] text-mist">Treibstoff</legend>
                    <div className="flex flex-wrap gap-2">{FUELS.map(f => <Chip key={f} active={fuels.includes(f)} onClick={() => toggle(fuels, f, setFuels)}>{f}</Chip>)}</div>
                  </fieldset>
                  <fieldset>
                    <legend className="mb-3 text-[11px] uppercase tracking-[0.2em] text-mist">Getriebe</legend>
                    <div className="flex flex-wrap gap-2">
                      <Chip active={trans === ''} onClick={() => setTrans('')}>Alle</Chip>
                      <Chip active={trans === 'Automat'} onClick={() => setTrans('Automat')}>Automat</Chip>
                      <Chip active={trans === 'Manuell'} onClick={() => setTrans('Manuell')}>Manuell</Chip>
                    </div>
                  </fieldset>
                  <div>
                    <label htmlFor="max-price" className="mb-3 flex justify-between text-[11px] uppercase tracking-[0.2em] text-mist">
                      <span>Preis bis</span><span className="normal-case tracking-normal text-chalk">{formatChf(maxPrice)}</span>
                    </label>
                    <input id="max-price" type="range" className="range w-full" min={priceFloor} max={priceCeil} step={1000} value={maxPrice} onChange={e => setMaxPrice(+e.target.value)} />
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="mt-8 flex items-center justify-between text-sm text-mist">
          <p aria-live="polite"><span className="text-chalk">{results.length}</span> {results.length === 1 ? 'Fahrzeug' : 'Fahrzeuge'}</p>
          {activeCount > 0 && (
            <button onClick={reset} className="inline-flex items-center gap-1.5 transition-colors hover:text-chalk"><X className="size-3.5" aria-hidden /> Filter zurücksetzen</button>
          )}
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          <AnimatePresence mode="popLayout">
            {results.map(v => <VehicleCard key={v.id} v={v} onInquire={inquire} />)}
          </AnimatePresence>
        </div>

        {results.length === 0 && (
          <div className="mt-4 rounded-2xl border border-dashed border-white/12 px-6 py-16 text-center">
            <p className="font-display text-2xl font-semibold text-chalk">Keine passenden Fahrzeuge</p>
            <p className="mx-auto mt-2 max-w-md text-silver">Passen Sie die Suche oder die Filter an. Oder fragen Sie uns direkt nach Ihrem Wunschfahrzeug.</p>
            <button onClick={reset} className="mt-6 rounded-full border border-white/20 px-5 py-2.5 text-sm text-chalk transition-colors hover:border-white/60">Filter zurücksetzen</button>
          </div>
        )}
      </div>
    </section>
  )
}
