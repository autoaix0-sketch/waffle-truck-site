// Site address + legal notice ("Mentions légales"). Used at build time by vite.config.js and tools/build-live.mjs.
export const SITE_URL = 'https://waffletruck40.fr'

// Company and e-mail: KOS, 19 Dec 2026. Address, SIRET, manager: official register (recherche-entreprises.api.gouv.fr).
// Capital: BODACC notice of 30 Jan 2020 (creation), no capital change published since.
// `npm run build:live` refuses to make the public version while a value is empty or `confirmed` is false.
export const legal = {
  confirmed: true,
  company: 'WAFFLE TRUCK',
  form: 'SARL',
  capital: '1 000 €',
  address: '1040 boulevard Saint-Vincent-de-Paul, Centre commercial Grand Mail, 40990 Saint-Paul-lès-Dax',
  siret: '880 938 444 00028',
  rcs: 'Dax 880 938 444',
  director: 'Teddy Hernandez, gérant',
  email: 'teddyhernandez@live.fr',
}

// What is still missing before the public version can be built.
export function legalMissing() {
  const out = ['company', 'form', 'capital', 'address', 'siret', 'rcs', 'director', 'email'].filter((k) => !legal[k])
  if (!legal.confirmed) out.push('confirmed')
  return out
}
