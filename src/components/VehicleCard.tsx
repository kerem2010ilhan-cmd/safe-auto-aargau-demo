import { useRef } from 'react'
import { Link } from 'react-router'
import { motion, useReducedMotion } from 'framer-motion'
import { ArrowUpRight, Calendar, Fuel, Gauge, Settings2 } from 'lucide-react'
import type { Vehicle } from '../data/vehicles'
import { formatChf, formatKm } from '../lib/format'
import { DemoBadge } from './ui'
import { VehicleImage } from './VehicleImage'

export function VehicleCard({ v, onInquire }: { v: Vehicle; onInquire: (v: Vehicle) => void }) {
  const card = useRef<HTMLElement>(null)
  const reduce = useReducedMotion()

  // Subtle 3D tilt following the cursor
  const onMove = (e: React.PointerEvent) => {
    if (reduce || e.pointerType !== 'mouse' || !card.current) return
    const r = card.current.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width - 0.5
    const y = (e.clientY - r.top) / r.height - 0.5
    card.current.style.transform = `perspective(1200px) rotateX(${-y * 3}deg) rotateY(${x * 4}deg)`
    card.current.style.setProperty('--mx', `${(x + 0.5) * 100}%`)
  }
  const onLeave = () => { if (card.current) card.current.style.transform = '' }

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.3 } }}
      transition={{ duration: 0.6, ease: [0.2, 0.7, 0.1, 1] }}
      className="group relative"
    >
      <article
        ref={card}
        onPointerMove={onMove}
        onPointerLeave={onLeave}
        className="relative flex h-full flex-col overflow-hidden rounded-2xl border border-white/[0.07] bg-graphite/60 transition-[transform,border-color] duration-500 hover:border-white/20"
        style={{ transitionTimingFunction: 'var(--ease-premium)' }}
      >
        <div className="relative aspect-[16/10] overflow-hidden bg-[radial-gradient(80%_70%_at_50%_30%,#2a2e34,#111316)]">
          <div aria-hidden className="absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100" style={{ background: 'radial-gradient(40% 60% at var(--mx,50%) 0%, rgba(255,255,255,.10), transparent 70%)' }} />
          <VehicleImage v={v} className="absolute inset-x-[6%] bottom-[8%] w-[88%] transition-transform duration-700 group-hover:scale-[1.04]" />
          {v.isDemo && <DemoBadge className="absolute left-4 top-4" />}
        </div>

        <div className="flex flex-1 flex-col p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-[11px] uppercase tracking-[0.2em] text-mist">{v.bodyType} · {v.year}</p>
              <h3 className="mt-1.5 font-display text-xl font-semibold tracking-tight text-chalk" style={{ fontStretch: '110%' }}>
                <Link to={`/fahrzeuge/${v.id}`} className="after:absolute after:inset-0 focus-visible:outline-none">{v.name}</Link>
              </h3>
            </div>
            <ArrowUpRight className="mt-1 size-5 shrink-0 text-mist transition-all duration-500 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-chalk" aria-hidden />
          </div>

          <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm text-silver">
            <div className="flex items-center gap-2"><dt className="sr-only">Jahrgang</dt><Calendar className="size-4 text-mist" aria-hidden /><dd>{v.year}</dd></div>
            <div className="flex items-center gap-2"><dt className="sr-only">Kilometerstand</dt><Gauge className="size-4 text-mist" aria-hidden /><dd>{formatKm(v.mileageKm)}</dd></div>
            <div className="flex items-center gap-2"><dt className="sr-only">Treibstoff</dt><Fuel className="size-4 text-mist" aria-hidden /><dd>{v.fuel}</dd></div>
            <div className="flex items-center gap-2"><dt className="sr-only">Getriebe</dt><Settings2 className="size-4 text-mist" aria-hidden /><dd>{v.transmission}</dd></div>
          </dl>

          <div className="mt-6 flex items-end justify-between gap-4 border-t border-white/[0.07] pt-5">
            <div>
              <p className="text-[11px] uppercase tracking-[0.18em] text-mist">{v.isDemo ? 'Beispielpreis' : 'Preis'}</p>
              <p className="font-display text-2xl font-semibold tracking-tight text-chalk">{formatChf(v.priceChf)}</p>
            </div>
            {/* relative z-10 keeps the button above the card-wide link */}
            <button
              onClick={() => onInquire(v)}
              className="relative z-10 rounded-full border border-white/15 px-4 py-2 text-sm text-chalk transition-colors hover:border-white/60 hover:bg-white/5"
            >
              Anfragen
            </button>
          </div>
        </div>
      </article>
    </motion.div>
  )
}
