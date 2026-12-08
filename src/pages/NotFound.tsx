import { useEffect } from 'react'
import { ArrowRight } from 'lucide-react'
import { ButtonLink } from '../components/ui'

export function NotFound({ title = 'Seite nicht gefunden', text = 'Diese Seite gibt es leider nicht. Vielleicht wurde sie verschoben oder die Adresse ist nicht ganz korrekt.' }: { title?: string; text?: string }) {
  useEffect(() => { document.title = `${title} · Safe Auto Aargau` }, [title])
  return (
    <section className="grain relative flex min-h-[90svh] items-center overflow-hidden bg-ink">
      <div className="mx-auto w-full max-w-[1440px] px-5 pt-24 sm:px-8 lg:px-12">
        <p className="eyebrow">Fehler 404</p>
        <h1 className="display text-metal mt-4 text-[clamp(5rem,20vw,16rem)]">404</h1>
        <p className="mt-4 font-display text-2xl font-semibold text-chalk">{title}</p>
        <p className="mt-2 max-w-md text-silver">{text}</p>
        <div className="mt-10 flex flex-wrap gap-3">
          <ButtonLink to="/">Zur Startseite <ArrowRight className="size-4" aria-hidden /></ButtonLink>
          <ButtonLink to="/#fahrzeuge" variant="ghost">Fahrzeuge ansehen</ButtonLink>
        </div>
      </div>
    </section>
  )
}
