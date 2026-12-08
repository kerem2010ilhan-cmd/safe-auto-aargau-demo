import { useRef } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import { Eye, Gem, Handshake, MessagesSquare } from 'lucide-react'
import { RevealHeading, Reveal } from '../components/ui'

gsap.registerPlugin(ScrollTrigger, useGSAP)

// Principles phrased as intentions – no guarantees or unverified service claims
const ITEMS = [
  { icon: MessagesSquare, title: 'Persönlicher Kontakt', text: 'Ein direkter Ansprechpartner, der zuhört und sich Zeit für Ihre Fragen nimmt.' },
  { icon: Eye, title: 'Transparenz', text: 'Klare Angaben zu jedem Fahrzeug, damit Sie in Ruhe vergleichen und entscheiden können.' },
  { icon: Gem, title: 'Qualität', text: 'Sorgfalt bei der Auswahl und Präsentation der Fahrzeuge, bis ins Detail.' },
  { icon: Handshake, title: 'Vertrauen', text: 'Ein ehrlicher, respektvoller Umgang. Die Grundlage für jede gute Entscheidung.' },
]

export function Principles() {
  const root = useRef<HTMLElement>(null)

  useGSAP(() => {
    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      // Cards cascade in, their index numbers count up from a blur
      gsap.from('[data-card]', {
        y: 60, opacity: 0, duration: 1.1, ease: 'expo.out', stagger: 0.12,
        scrollTrigger: { trigger: '[data-grid]', start: 'top 80%' },
      })
      gsap.from('[data-rule]', {
        scaleX: 0, transformOrigin: 'left', duration: 1.6, ease: 'expo.out',
        scrollTrigger: { trigger: '[data-grid]', start: 'top 85%' },
      })
    })
  }, { scope: root })

  return (
    <section ref={root} id="werte" aria-labelledby="werte-title" className="grain relative overflow-hidden bg-carbon py-28 md:py-40">
      <div aria-hidden className="absolute -right-40 top-0 size-[40rem] rounded-full bg-[radial-gradient(circle,rgba(200,16,46,0.10),transparent_65%)]" />
      <div className="relative mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        <div className="grid gap-8 md:grid-cols-[1fr_auto] md:items-end">
          <div>
            <Reveal><p className="eyebrow mb-6">Warum wir</p></Reveal>
            <RevealHeading id="werte-title" text="Vier Prinzipien." className="display text-[clamp(2.6rem,7vw,6.5rem)] text-chalk" />
          </div>
          <Reveal delay={0.1}><p className="max-w-sm text-silver">Worauf es beim Fahrzeugkauf ankommt. Vorgeschlagene Werte für den Auftritt von Safe Auto Aargau.</p></Reveal>
        </div>

        <div data-rule className="mt-16 h-px bg-gradient-to-r from-white/40 via-white/10 to-transparent" />

        <div data-grid className="grid sm:grid-cols-2 lg:grid-cols-4">
          {ITEMS.map(({ icon: Icon, title, text }, i) => (
            <article
              key={title}
              data-card
              className="group relative border-white/[0.07] py-10 sm:px-6 sm:[&:nth-child(odd)]:pl-0 lg:border-r lg:px-8 lg:first:pl-0 lg:last:border-r-0 max-sm:border-b"
            >
              <div className="relative grid size-14 place-items-center rounded-2xl border border-white/10 bg-white/[0.03] transition-all duration-500 group-hover:border-white/30 group-hover:bg-white/[0.07]">
                <Icon className="size-6 text-silver transition-colors duration-500 group-hover:text-chalk" strokeWidth={1.4} aria-hidden />
                <span aria-hidden className="absolute -right-1 -top-1 size-2 rounded-full bg-signal opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
              </div>
              <p aria-hidden className="mt-10 font-display text-sm text-mist">0{i + 1}</p>
              <h3 lang="de" className="display mt-2 text-[1.6rem] text-chalk [font-stretch:105%] [hyphens:auto] [overflow-wrap:anywhere] lg:text-[clamp(1.3rem,1.9vw,1.75rem)]">{title}</h3>
              <p className="mt-4 text-silver">{text}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
