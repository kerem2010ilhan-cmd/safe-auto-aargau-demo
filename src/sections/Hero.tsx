import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import { ArrowDown, ArrowRight } from 'lucide-react'
import { ButtonLink } from '../components/ui'
import { HashLink } from '../components/HashLink'
import { BUSINESS } from '../config/site'
import type { SceneProgress } from '../three/HeroScene'

gsap.registerPlugin(ScrollTrigger, useGSAP)

// Three.js is loaded lazily in its own chunk, after the page shell has rendered
const HeroScene = lazy(() => import('../three/HeroScene'))

function webglAvailable() {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch { return false }
}

export function Hero() {
  const root = useRef<HTMLElement>(null)
  const progress = useRef<SceneProgress>({ current: 0 }).current
  const [ready, setReady] = useState(false)
  const [env] = useState(() => ({
    reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
    mobile: matchMedia('(max-width: 1023px)').matches, // phones + portrait tablets: stacked layout
    webgl: webglAvailable(),
  }))

  // Mount the 3D scene once the browser is idle so first paint stays fast
  useEffect(() => {
    if (!env.webgl) return
    const w = window as Window & { requestIdleCallback?: (cb: () => void) => number }
    // On phones, wait until the headline intro has played: shader compilation
    // would otherwise compete with it for the main thread.
    if (env.mobile) {
      const t = window.setTimeout(() => setReady(true), 1800)
      return () => clearTimeout(t)
    }
    const t = window.setTimeout(() => setReady(true), 1200) // fallback if the browser never idles
    const id = w.requestIdleCallback?.(() => setReady(true))
    return () => {
      clearTimeout(t)
      if (id !== undefined) (window as Window & { cancelIdleCallback?: (n: number) => void }).cancelIdleCallback?.(id)
    }
  }, [env.webgl, env.mobile])

  useGSAP(() => {
    const mm = gsap.matchMedia()
    // Intro: headline lines rise, supporting elements fade in
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.from('[data-line] > span', { yPercent: 115, duration: 1.4, ease: 'expo.out', stagger: 0.12, delay: 0.15 })
      gsap.from('[data-fade]', { opacity: 0, y: 24, duration: 1.2, ease: 'expo.out', stagger: 0.1, delay: 0.7 })
      gsap.from('[data-scene]', { opacity: 0, scale: 1.06, duration: 2.4, ease: 'expo.out' })

      // Scroll: parallax out + drive the 3D camera dolly
      gsap.timeline({
        scrollTrigger: {
          trigger: root.current,
          start: 'top top',
          end: 'bottom top',
          scrub: 0.6,
          onUpdate: self => { progress.current = self.progress },
        },
      })
        .to('[data-copy]', { yPercent: -18, opacity: 0, ease: 'none' }, 0)
        .to('[data-scene]', { yPercent: 12, ease: 'none' }, 0)
    })
  }, { scope: root })

  return (
    <section ref={root} aria-labelledby="hero-title" className="grain relative isolate flex min-h-[100svh] flex-col overflow-hidden bg-ink">
      {/* Studio backdrop */}
      <div aria-hidden className="absolute inset-0 -z-20 bg-[radial-gradient(70%_60%_at_70%_40%,#23272d_0%,#0b0c0e_70%)]" />
      {/* Scrim: keeps the headline legible over the 3D scene (taller on mobile, where copy sits below the wheel) */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 z-0 h-[62%] bg-gradient-to-t from-ink via-ink/85 to-transparent lg:-z-10 lg:h-1/2 lg:via-ink/60" />
      <div aria-hidden className="absolute left-0 right-0 top-[62%] -z-10 h-px bg-gradient-to-r from-transparent via-white/15 to-transparent" />

      <div data-scene className="absolute inset-0 -z-10">
        {ready && (
          <Suspense fallback={null}>
            <HeroScene progress={progress} reduced={env.reduced} mobile={env.mobile} />
          </Suspense>
        )}
      </div>

      <div data-copy className="relative z-10 mx-auto flex w-full max-w-[1440px] flex-1 flex-col justify-end px-5 pb-14 pt-32 sm:px-8 lg:justify-center lg:px-12 lg:pb-24">
        <p data-fade className="eyebrow mb-6 text-silver">{BUSINESS.city} · Aargau</p>
        <h1 id="hero-title" className="display max-w-[11ch] text-[clamp(3.1rem,11vw,10rem)] text-chalk" aria-label="Find your next drive.">
          <span data-line className="block overflow-hidden pb-[0.04em]"><span className="inline-block">Find your</span></span>
          <span data-line className="block overflow-hidden pb-[0.04em]"><span className="inline-block text-metal">next drive.</span></span>
        </h1>
        <p data-fade className="mt-7 max-w-md text-lg text-silver md:text-xl">Entdecken Sie Ihr nächstes Fahrzeug.</p>
        <div data-fade className="mt-10 flex flex-wrap gap-3">
          <ButtonLink to="/#fahrzeuge" onClick={e => { e.preventDefault(); document.getElementById('fahrzeuge')?.scrollIntoView({ behavior: env.reduced ? 'auto' : 'smooth' }); history.replaceState(null, '', '#fahrzeuge') }}>
            Fahrzeuge entdecken <ArrowRight className="size-4 transition-transform duration-500 group-hover:translate-x-1" aria-hidden />
          </ButtonLink>
          <ButtonLink to="/#kontakt" variant="ghost" onClick={e => { e.preventDefault(); document.getElementById('kontakt')?.scrollIntoView({ behavior: env.reduced ? 'auto' : 'smooth' }); history.replaceState(null, '', '#kontakt') }}>
            Kontakt aufnehmen
          </ButtonLink>
        </div>
      </div>

      <div className="relative z-10 mx-auto flex w-full max-w-[1440px] items-end justify-between px-5 pb-6 text-[11px] uppercase tracking-[0.2em] text-mist sm:px-8 lg:px-12">
        <p data-fade className="max-w-[60%] normal-case tracking-normal text-amber-200/80 lg:invisible">Inoffizielles Website-Konzept · Darstellung ohne echte Fahrzeugfotos</p>
        <HashLink data-fade to="/#fahrzeuge" className="hidden items-center gap-2 transition-colors hover:text-chalk sm:flex">
          Scroll <ArrowDown className="size-3.5 animate-bounce" aria-hidden />
        </HashLink>
      </div>
    </section>
  )
}
