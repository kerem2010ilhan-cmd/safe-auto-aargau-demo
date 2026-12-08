import { useEffect, type ReactNode } from 'react'
import { Link } from 'react-router'
import { ArrowLeft } from 'lucide-react'
import { BUSINESS } from '../config/site'

function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  useEffect(() => { document.title = `${title} · ${BUSINESS.name} (Konzept)` }, [title])
  return (
    <article className="bg-ink pb-28 pt-36 md:pt-44">
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        <Link to="/" className="inline-flex items-center gap-2 text-sm text-mist transition-colors hover:text-chalk"><ArrowLeft className="size-4" aria-hidden /> Startseite</Link>
        <p className="eyebrow mt-10">Rechtliches</p>
        <h1 lang="de" className="display mt-4 text-[clamp(2.1rem,9vw,6rem)] text-chalk [hyphens:auto] [overflow-wrap:anywhere]">{title}</h1>
        <p role="note" className="mt-10 max-w-3xl rounded-xl border border-amber-300/25 bg-amber-300/[0.06] p-4 text-sm text-amber-100/90">
          Platzhalter für ein inoffizielles Website-Konzept. Markierte Angaben fehlen und müssen von {BUSINESS.name} ergänzt werden. Vor einer Veröffentlichung rechtlich prüfen lassen.
        </p>
        <div className="legal mt-14 max-w-3xl">{children}</div>
      </div>
    </article>
  )
}

const Todo = ({ children }: { children: ReactNode }) => <span className="todo">{children}</span>

export function Impressum() {
  return (
    <LegalPage title="Impressum">
      <h2>Anbieter</h2>
      <p>{BUSINESS.name}<br />{BUSINESS.street}<br />{BUSINESS.zip} {BUSINESS.city}<br />{BUSINESS.country}</p>
      <h2>Kontakt</h2>
      <p>Telefon: <a href={BUSINESS.phoneHref}>{BUSINESS.phoneDisplay}</a><br />E-Mail: <Todo>E-Mail-Adresse ergänzen</Todo></p>
      <h2>Vertretungsberechtigte Person</h2>
      <p><Todo>Vor- und Nachname ergänzen</Todo></p>
      <h2>Rechtsform, Handelsregister und UID</h2>
      <p>Rechtsform: <Todo>ergänzen</Todo><br />Handelsregistereintrag: <Todo>falls vorhanden, ergänzen</Todo><br />UID / MWST-Nummer: <Todo>falls vorhanden, ergänzen (CHE-…)</Todo></p>
      <h2>Haftungsausschluss</h2>
      <p>Die Inhalte dieser Website werden mit Sorgfalt erstellt. Für die Richtigkeit, Vollständigkeit und Aktualität wird keine Gewähr übernommen. Fahrzeugangaben sind unverbindlich; massgebend sind die Angaben im Kaufvertrag. <Todo>Formulierung rechtlich prüfen</Todo></p>
      <h2>Urheberrecht</h2>
      <p>Texte, Gestaltung und Grafiken dieser Website sind urheberrechtlich geschützt.</p>
    </LegalPage>
  )
}

export function Datenschutz() {
  return (
    <LegalPage title="Datenschutz">
      <h2>Verantwortliche Stelle</h2>
      <p>{BUSINESS.name}, {BUSINESS.street}, {BUSINESS.zip} {BUSINESS.city}, {BUSINESS.country}<br />Telefon: <a href={BUSINESS.phoneHref}>{BUSINESS.phoneDisplay}</a> · E-Mail: <Todo>ergänzen</Todo></p>
      <h2>Grundsatz</h2>
      <p>Personendaten werden nach dem Schweizer Datenschutzgesetz (DSG) bearbeitet und nur, soweit dies für die Beantwortung von Anfragen, den Fahrzeugverkauf oder den sicheren Betrieb der Website nötig ist.</p>
      <h2>Kontaktformular und Anfragen</h2>
      <p>Angaben aus dem Kontaktformular, per Telefon oder E-Mail (z. B. Name, Kontaktdaten, Fahrzeuginteresse, Nachricht) werden zur Bearbeitung Ihrer Anfrage verwendet. Formular-Dienst und Speicherort: <Todo>ergänzen, sobald eingerichtet</Todo></p>
      <h2>Hosting und Server-Logs</h2>
      <p>Beim Aufruf der Website speichert der Hosting-Anbieter technisch notwendige Daten (z. B. IP-Adresse, Zeitpunkt, aufgerufene Seite). Anbieter und Serverstandort: <Todo>ergänzen</Todo></p>
      <h2>Externe Dienste</h2>
      <p>Schriftarten werden derzeit über Google Fonts geladen, wodurch die IP-Adresse an Google übermittelt wird. <Todo>Empfehlung: Schriften selbst hosten oder hier offenlegen</Todo> Der Link «Route planen» führt zu Google Maps; Daten werden erst beim Anklicken übermittelt.</p>
      <h2>Ihre Rechte</h2>
      <p>Sie können Auskunft über Ihre Personendaten verlangen sowie deren Berichtigung oder Löschung. Wenden Sie sich dazu an die oben genannte Stelle. Beschwerden können an den Eidgenössischen Datenschutz- und Öffentlichkeitsbeauftragten (EDÖB) gerichtet werden.</p>
      <p>Stand: <Todo>Datum ergänzen</Todo></p>
    </LegalPage>
  )
}
