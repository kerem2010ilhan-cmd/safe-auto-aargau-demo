import { useEffect, useLayoutEffect } from 'react'
import { Outlet, useLocation } from 'react-router'
import { MotionConfig } from 'framer-motion'
import { Nav } from './Nav'
import { Footer } from './Footer'

export function Layout() {
  const { pathname, hash } = useLocation()

  // We handle scroll position ourselves on navigation
  useEffect(() => { history.scrollRestoration = 'manual' }, [])

  // On route change: jump to the requested section, or to the top.
  // Instant (not smooth) after a page change, because the new page is still
  // laying out and a smooth scroll would stop short.
  useLayoutEffect(() => {
    if (hash) {
      const id = hash.slice(1)
      let tries = 0
      const jump = () => {
        const el = document.getElementById(id)
        if (!el) { if (tries++ < 20) setTimeout(jump, 50); return }
        el.scrollIntoView({ behavior: 'instant', block: 'start' })
        // re-align once late content (fonts, reveal animations) has settled
        setTimeout(() => el.scrollIntoView({ behavior: 'instant', block: 'start' }), 350)
      }
      jump()
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' })
    }
  }, [pathname, hash])

  return (
    <MotionConfig reducedMotion="user">
      <a href="#main" className="fixed left-4 top-[-60px] z-[100] rounded-full bg-chalk px-5 py-2.5 text-sm font-medium text-ink transition-[top] focus:top-4">
        Zum Inhalt springen
      </a>
      <Nav />
      <main id="main" tabIndex={-1}>
        <Outlet />
      </main>
      <Footer />
      {/* Persistent concept notice */}
      <div className="pointer-events-none fixed bottom-3 left-3 z-40 hidden lg:block">
        <p className="rounded-full border border-amber-300/30 bg-ink/80 px-3.5 py-1.5 text-[11px] tracking-wide text-amber-200/90 backdrop-blur">
          Inoffizielles Konzept · nicht autorisiert
        </p>
      </div>
    </MotionConfig>
  )
}
