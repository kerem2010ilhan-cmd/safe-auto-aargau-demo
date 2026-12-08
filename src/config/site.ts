/**
 * Verified business facts – the ONLY company information used on the site.
 * Do not add anything here that the business has not confirmed.
 */
export const BUSINESS = {
  name: 'Safe Auto Aargau',
  street: 'Aarauerstrasse 56',
  zip: '5116',
  city: 'Schinznach-Bad',
  country: 'Schweiz',
  phoneDisplay: '076 582 68 68',
  phoneHref: 'tel:+41765826868',
  mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Aarauerstrasse%2056%2C%205116%20Schinznach-Bad',
} as const

/**
 * Contact form endpoint (e.g. Formspree, Basin, own server).
 * Leave empty until a real endpoint exists – the form then tells visitors
 * honestly that online sending is not active and offers the phone number.
 */
export const FORM_ENDPOINT = ''

export const NAV_LINKS = [
  { href: '/#fahrzeuge', label: 'Fahrzeuge' },
  { href: '/#ueber-uns', label: 'Über uns' },
  { href: '/#werte', label: 'Werte' },
  { href: '/#kontakt', label: 'Kontakt' },
] as const
