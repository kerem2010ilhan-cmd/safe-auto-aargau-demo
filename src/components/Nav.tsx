import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { AnimatePresence, motion } from 'framer-motion'
import { Phone } from 'lucide-react'
import { BUSINESS, NAV_LINKS } from '../config/site'
import { HashLink } from './HashLink'

export function Logo({ className = '' }: { className?: string }) {
  return (
    <span className={`flex items-center gap-3 ${className}`}>
      <svg viewBox="0 0 64 64" className="size-9" aria-hidden>
        <rect x="1" y="1" width="62" height="62" rx="14" fill="none" stroke="currentColor" strokeOpacity=".25" strokeWidth="1.5" />
        <path d="M14 40c4-9 10-14 18-14s14 5 18 14" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        <path d="M12 44h40" stroke="#c8102e" strokeWidth="3" strokeLinecap="round" />
      </svg>
      <span className="flex flex-col leading-none">
        <span className="font-display text-[15px] font-bold uppercase tracking-[0.08em]" style={{ fontStretch: '115%' }}>Safe Auto</span>
        <span className="mt-1 text-[10px] uppercase tracking-[0.32em] text-mist">Aargau</span>
      </span>
    </span>
  )
}

export function Nav() {
  const [scrolled, setScrolled] = useState(false)
  const [hidden, setHidden] = useState(false)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState('')
  const { pathname } = useLocation()

  // Solid background after scrolling; hide on scroll down, show on scroll up
  useEffect(() => {
    let last = scrollY
    const onScroll = () => {
      const y = scrollY
      setScrolled(y > 30)
      setHidden(y > 400 && y > last + 4)
      if (y < last - 4 || y < 400) setHidden(false)
      last = y
    }
    onScroll()
    addEventListener('scroll', onScroll, { passive: true })
    return () => removeEventListener('scroll', onScroll)
  }, [])

  // Highlight the section currently in view (home page only)
  useEffect(() => {
    if (pathname !== '/') { setActive(''); return }
    const ids = NAV_LINKS.map(l => l.href.split('#')[1])
    const io = new IntersectionObserver(
      entries => entries.forEach(e => { if (e.isIntersecting) setActive(e.target.id) }),
      { rootMargin: '-45% 0px -50% 0px' },
    )
    const t = setTimeout(() => ids.forEach(id => { const el = document.getElementById(id); if (el) io.observe(el) }), 300)
    return () => { clearTimeout(t); io.disconnect() }
  }, [pathname])

  // Menu: lock scroll, close on Escape and route change
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [open])
  useEffect(() => setOpen(false), [pathname])

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-[transform,background-color,border-color] duration-500 ${hidden && !open ? '-translate-y-full' : ''} ${
        // No backdrop-filter while the menu is open: it would make the header the
        // containing block of the fixed full-screen menu and clip it.
        open ? 'border-b border-white/[0.07] bg-ink' : scrolled ? 'border-b border-white/[0.07] bg-ink/75 backdrop-blur-xl' : 'border-b border-transparent'
      }`}
      style={{ transitionTimingFunction: 'var(--ease-premium)' }}
    >
      <div className="mx-auto flex h-18 max-w-[1440px] items-center justify-between px-5 sm:px-8 lg:px-12">
        <Link to="/" aria-label={`${BUSINESS.name} – Startseite`} className="text-chalk"><Logo /></Link>

        <nav aria-label="Hauptnavigation" className="hidden items-center gap-9 lg:flex">
          {NAV_LINKS.map(l => {
            const isActive = active === l.href.split('#')[1]
            return (
              <HashLink key={l.href} to={l.href} className={`group relative text-[13px] uppercase tracking-[0.16em] transition-colors ${isActive ? 'text-chalk' : 'text-mist hover:text-chalk'}`}>
                {l.label}
                <span className={`absolute -bottom-1.5 left-0 h-px w-full origin-left bg-signal transition-transform duration-500 ${isActive ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'}`} />
              </HashLink>
            )
          })}
          <a href={BUSINESS.phoneHref} className="inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-[13px] text-chalk transition-colors hover:border-white/50">
            <Phone className="size-3.5" aria-hidden /> {BUSINESS.phoneDisplay}
          </a>
        </nav>

        <button
          className="relative -mr-2 size-11 lg:hidden"
          onClick={() => setOpen(o => !o)}
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? 'Menü schliessen' : 'Menü öffnen'}
        >
          <span className={`absolute left-2.5 right-2.5 h-px bg-chalk transition-all duration-500 ${open ? 'top-1/2 rotate-45' : 'top-[17px]'}`} />
          <span className={`absolute left-2.5 right-2.5 h-px bg-chalk transition-all duration-500 ${open ? 'top-1/2 -rotate-45' : 'top-[26px]'}`} />
        </button>
      </div>

      <AnimatePresence>
        {open && (
          <motion.nav
            id="mobile-menu"
            aria-label="Mobile Navigation"
            className="fixed inset-x-0 top-18 bottom-0 flex flex-col overflow-y-auto bg-ink px-5 pb-10 pt-6 sm:px-8 lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.25 } }}
          >
            {NAV_LINKS.map((l, i) => (
              <motion.div key={l.href} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0, transition: { delay: 0.05 + i * 0.06, duration: 0.6, ease: [0.2, 0.7, 0.1, 1] } }}>
                <HashLink to={l.href} onClick={() => setOpen(false)} className="display block border-b border-white/[0.07] py-5 text-4xl text-chalk">
                  {l.label}
                </HashLink>
              </motion.div>
            ))}
            <motion.a
              href={BUSINESS.phoneHref}
              className="mt-10 inline-flex h-14 items-center justify-center gap-3 rounded-full bg-chalk font-medium text-ink"
              initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { delay: 0.35 } }}
            >
              <Phone className="size-4" aria-hidden /> {BUSINESS.phoneDisplay} anrufen
            </motion.a>
            <p className="mt-6 text-sm text-mist">{BUSINESS.street}, {BUSINESS.zip} {BUSINESS.city}</p>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  )
}
