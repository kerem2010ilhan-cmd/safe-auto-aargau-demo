import { useRef } from 'react'
import { motion, useScroll, useTransform } from 'framer-motion'
import { BadgeCheck, Lightbulb } from 'lucide-react'
import { BUSINESS } from '../config/site'
import { Reveal, RevealHeading } from '../components/ui'

const PILLARS = [
  { t: 'Persönliche Beratung', d: 'Zeit für Ihre Fragen und eine Beratung, die sich an Ihren Bedürfnissen orientiert.' },
  { t: 'Leidenschaft für Automobile', d: 'Freude an Fahrzeugen, die man im Gespräch und in jedem Detail spürt.' },
  { t: 'Professionelle Präsentation', d: 'Fahrzeuge, die sorgfältig vorbereitet und klar beschrieben präsentiert werden.' },
  { t: 'Unkomplizierter Kauf', d: 'Ein geradliniger Ablauf, vom ersten Kontakt bis zur Übergabe.' },
]

export function About() {
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const x = useTransform(scrollYProgress, [0, 1], ['6%', '-22%'])

  return (
    <section ref={ref} id="ueber-uns" aria-labelledby="about-title" className="relative overflow-hidden bg-chalk py-28 text-ink md:py-40">
      {/* Oversized parallax type */}
      <motion.p aria-hidden style={{ x }} className="display pointer-events-none absolute -top-2 left-0 whitespace-nowrap text-[22vw] leading-none text-ink/[0.04]">
        Safe Auto Aargau
      </motion.p>

      <div className="relative mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        <Reveal><p className="eyebrow mb-6 !text-ink/50">Über uns</p></Reveal>
        <RevealHeading id="about-title" text="Mehr als nur ein Fahrzeug." className="display max-w-[14ch] text-[clamp(2.6rem,7.2vw,7rem)]" />

        <div className="mt-16 grid gap-14 lg:grid-cols-[1fr_1.1fr] lg:gap-24">
          <div>
            <Reveal>
              <p className="inline-flex items-center gap-2 rounded-full border border-ink/15 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.14em] text-ink/60">
                <Lightbulb className="size-3.5" aria-hidden /> Vorgeschlagene Markenbotschaft
              </p>
            </Reveal>
            <Reveal delay={0.05}>
              <p className="mt-6 text-xl leading-relaxed text-ink/80 md:text-2xl">
                Ein Autokauf ist mehr als eine Transaktion. Es geht um Vertrauen, um ehrliche Gespräche und um das gute Gefühl, die richtige Wahl getroffen zu haben.
              </p>
            </Reveal>
            <Reveal delay={0.1}>
              <p className="mt-6 text-ink/65">
                Diese Texte sind ein Vorschlag für den Markenauftritt von {BUSINESS.name} und müssen vom Unternehmen bestätigt oder angepasst werden. Sie beschreiben eine Haltung, keine überprüften Leistungen.
              </p>
            </Reveal>

            <Reveal delay={0.15}>
              <div className="mt-10 rounded-2xl bg-ink p-6 text-chalk">
                <p className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.18em] text-mist">
                  <BadgeCheck className="size-4 text-chalk" aria-hidden /> Bestätigte Angaben
                </p>
                <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                  <div><dt className="text-mist">Unternehmen</dt><dd>{BUSINESS.name}</dd></div>
                  <div><dt className="text-mist">Branche</dt><dd>Occasionen / Fahrzeughandel</dd></div>
                  <div><dt className="text-mist">Adresse</dt><dd>{BUSINESS.street}, {BUSINESS.zip} {BUSINESS.city}</dd></div>
                  <div><dt className="text-mist">Telefon</dt><dd><a href={BUSINESS.phoneHref} className="underline-offset-4 hover:underline">{BUSINESS.phoneDisplay}</a></dd></div>
                </dl>
              </div>
            </Reveal>
          </div>

          <ol className="border-t border-ink/10">
            {PILLARS.map((p, i) => (
              <Reveal key={p.t} delay={i * 0.06}>
                <li className="group grid grid-cols-[3rem_1fr] gap-4 border-b border-ink/10 py-7">
                  <span className="font-display text-sm text-ink/40">0{i + 1}</span>
                  <div>
                    <h3 className="font-display text-xl font-semibold tracking-tight transition-transform duration-500 group-hover:translate-x-1 md:text-2xl" style={{ fontStretch: '110%' }}>{p.t}</h3>
                    <p className="mt-2 text-ink/65">{p.d}</p>
                  </div>
                </li>
              </Reveal>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}
