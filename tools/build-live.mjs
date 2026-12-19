// Build the live site: only Demo 2 (Golden Crunch), served at the root "/".
// 1. vite build -> dist/
// 2. dist/02-golden-crunch/index.html -> dist-live/index.html, plus dist/assets/ and dist/img/
//    and dist/mentions-legales/ -> dist-live/mentions-legales/, plus robots.txt and sitemap.xml
// 3. check that every /assets/... and /img/... path in the two pages exists
// Test version (hidden from Google, legal notice may be incomplete): node tools/build-live.mjs --draft
import { execSync } from 'node:child_process'
import { cpSync, existsSync, readFileSync, rmSync, mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { SITE_URL, legalMissing } from '../shared/legal.js'

// Hide the live site from Google until the owner says OK.
// Set to false (then build + deploy) when the site should show on Google.
// 19 Dec 2026: launch on waffletruck40.fr. `--draft` keeps the page hidden.
const DRAFT = process.argv.includes('--draft')
const NOINDEX = DRAFT

const gaps = legalMissing()
if (gaps.length && !DRAFT) {
  console.error(`build:live STOPPED: fill shared/legal.js first (missing: ${gaps.join(', ')}). Test version: node tools/build-live.mjs --draft`)
  process.exit(1)
}

const root = resolve(import.meta.dirname, '..')
const dist = resolve(root, 'dist')
const live = resolve(root, 'dist-live')

execSync('npx vite build', { cwd: root, stdio: 'inherit' })

rmSync(live, { recursive: true, force: true })
mkdirSync(live)
const pages = ['index.html', 'mentions-legales/index.html']
cpSync(resolve(dist, '02-golden-crunch/index.html'), resolve(live, 'index.html'))
cpSync(resolve(dist, 'mentions-legales/index.html'), resolve(live, 'mentions-legales/index.html'))
// Copy only the assets Demo 2 really loads (its own JS/CSS + the shared chunks it imports),
// not the chunks of the unused demos 01 and 03 (26 Nov 2026: they carry price data and must not be published).
mkdirSync(resolve(live, 'assets'))
const todo = [...pages.map((p) => readFileSync(resolve(live, p), 'utf8')).join('\n').matchAll(/\/assets\/([^"'\s)?#,]+)/g)].map((m) => m[1])
const seen = new Set()
while (todo.length) {
  const f = todo.pop()
  if (seen.has(f)) continue
  seen.add(f)
  cpSync(resolve(dist, 'assets', f), resolve(live, 'assets', f))
  if (f.endsWith('.js')) {
    for (const m of readFileSync(resolve(dist, 'assets', f), 'utf8').matchAll(/(?:from|import)\s*\(?\s*["']\.\/([^"']+\.(?:js|css))["']/g)) todo.push(m[1])
  }
}
cpSync(resolve(dist, 'img'), resolve(live, 'img'), { recursive: true })

let html = readFileSync(resolve(live, 'index.html'), 'utf8')
if (NOINDEX && !html.includes('name="robots"')) {
  html = html.replace('<meta name="viewport"', '<meta name="robots" content="noindex">\n  <meta name="viewport"')
  if (!html.includes('name="robots"')) throw new Error('build:live: could not add the noindex tag')
  writeFileSync(resolve(live, 'index.html'), html)
}
writeFileSync(resolve(live, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`)
writeFileSync(resolve(live, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${SITE_URL}/</loc></url>\n</urlset>\n`)

const all = pages.map((p) => readFileSync(resolve(live, p), 'utf8')).join('\n')
const left = all.match(/%[A-Z]+_[A-Z]+%/g)
if (left) throw new Error('build:live: not filled: ' + left.join(', '))
const paths = [...new Set(all.match(/\/(?:assets|img)\/[^"'\s)?#,]+/g) ?? [])]
const missing = paths.filter((p) => !existsSync(resolve(live, '.' + p)))

if (missing.length) {
  console.error(`\nbuild:live FAILED, ${missing.length} missing file(s):`)
  for (const p of missing) console.error('  ' + p)
  process.exit(1)
}
console.log(`\nbuild:live OK: dist-live/ ready, ${paths.length} /assets and /img paths checked, noindex ${NOINDEX ? 'ON' : 'OFF'}.`)
