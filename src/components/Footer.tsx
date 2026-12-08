import { Link } from 'react-router'
import { BUSINESS, NAV_LINKS } from '../config/site'
import { HashLink } from './HashLink'
import { Logo } from './Nav'

export function Footer() {
  return (
    <footer className="relative border-t border-white/[0.07] bg-carbon">
      <div className="mx-auto max-w-[1440px] px-5 pt-20 sm:px-8 lg:px-12">
        <div className="grid gap-14 pb-16 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <Logo className="text-chalk" />
            <p className="mt-6 max-w-xs text-sm text-mist">Occasionen in Schinznach-Bad. Persönlich, unkompliziert, im Aargau.</p>
          </div>
          <div>
            <h2 className="mb-5 text-[11px] font-medium uppercase tracking-[0.24em] text-mist">Navigation</h2>
            <ul className="space-y-2.5 text-sm">
              {NAV_LINKS.map(l => (
                <li key={l.href}><HashLink to={l.href} className="text-silver transition-colors hover:text-chalk">{l.label}</HashLink></li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="mb-5 text-[11px] font-medium uppercase tracking-[0.24em] text-mist">Kontakt</h2>
            <address className="space-y-2.5 text-sm not-italic text-silver">
              <p>{BUSINESS.name}<br />{BUSINESS.street}<br />{BUSINESS.zip} {BUSINESS.city}<br />{BUSINESS.country}</p>
              <p><a href={BUSINESS.phoneHref} className="transition-colors hover:text-chalk">Telefon {BUSINESS.phoneDisplay}</a></p>
            </address>
          </div>
          <div>
            <h2 className="mb-5 text-[11px] font-medium uppercase tracking-[0.24em] text-mist">Rechtliches</h2>
            <ul className="space-y-2.5 text-sm">
              <li><Link to="/impressum" className="text-silver transition-colors hover:text-chalk">Impressum</Link></li>
              <li><Link to="/datenschutz" className="text-silver transition-colors hover:text-chalk">Datenschutz</Link></li>
            </ul>
          </div>
        </div>

        <p aria-hidden className="display select-none overflow-hidden whitespace-nowrap text-[17vw] leading-[0.8] text-white/[0.035] lg:text-[15vw]">Safe Auto</p>

        <div className="flex flex-col gap-3 border-t border-white/[0.07] py-7 text-xs text-mist md:flex-row md:items-center md:justify-between">
          <p>© {new Date().getFullYear()} {BUSINESS.name}</p>
          <p className="text-amber-200/80">Inoffizielles Website-Konzept, nicht von {BUSINESS.name} autorisiert. Fahrzeuge auf dieser Seite sind fiktive Beispiele.</p>
        </div>
      </div>
    </footer>
  )
}
