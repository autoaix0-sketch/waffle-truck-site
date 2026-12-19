import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import { info } from './shared/info.js'
import { SITE_URL, legal } from './shared/legal.js'

const r = (p) => resolve(import.meta.dirname, p)
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

// Business card for Google. Hours, phone and address come from shared/info.js: change them there only.
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const hhmm = (min) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`
const [postalCode, ...city] = info.city.split(' ')
const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'FastFoodRestaurant',
  name: info.name,
  url: `${SITE_URL}/`,
  image: `${SITE_URL}/img/og-waffle-truck.jpg`,
  telephone: info.tel,
  priceRange: '10–20 €',
  servesCuisine: ['Bubble waffles', 'Burgers', 'Glaces', 'Bubble tea'],
  address: { '@type': 'PostalAddress', streetAddress: info.address, postalCode, addressLocality: city.join(' '), addressCountry: 'FR' },
  geo: { '@type': 'GeoCoordinates', latitude: 43.7272461, longitude: -1.0373336 },
  hasMap: info.maps,
  hasMenu: `${SITE_URL}/#carte`,
  openingHoursSpecification: info.schedule.flatMap((h, day) =>
    h ? [{ '@type': 'OpeningHoursSpecification', dayOfWeek: DAYS[day], opens: hhmm(h[0]), closes: hhmm(h[1]) }] : []),
  sameAs: info.socials.map(([, url]) => url),
}

const row = (label, value) => `<div><dt>${label}</dt><dd>${value ? esc(value) : '<mark>À COMPLÉTER</mark>'}</dd></div>`
const legalEditor = `<dl>
      ${row('Société', [legal.company, legal.form].filter(Boolean).join(', '))}
      ${row('Capital social', legal.capital)}
      ${row('Siège social', legal.address)}
      ${row('SIRET', legal.siret)}
      ${row('RCS', legal.rcs)}
      ${row('Directeur de la publication', legal.director)}
      ${row('Téléphone', info.phone)}
      ${row('E-mail', legal.email)}
    </dl>`

const fill = {
  name: 'fill-site-info',
  transformIndexHtml: {
    order: 'pre',
    handler: (html) => html
      .replaceAll('%SITE_URL%', SITE_URL)
      .replace('%JSON_LD%', () => JSON.stringify(jsonLd).replace(/</g, '\\u003c'))
      .replace('%LEGAL_EDITOR%', () => legalEditor),
  },
}

export default defineConfig({
  plugins: [fill],
  build: {
    rollupOptions: {
      input: {
        home: r('index.html'),
        cosmic: r('01-cosmic-ovni/index.html'),
        golden: r('02-golden-crunch/index.html'),
        street: r('03-street-truck-pop/index.html'),
        legal: r('mentions-legales/index.html'),
      },
    },
  },
})
