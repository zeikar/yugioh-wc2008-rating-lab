// GitHub Pages has no SPA rewrite, so a deep link needs a file to answer it. Run after
// `pnpm build`: every research page gets a copy of the app and answers 200, since search
// engines drop a page that answers 404. Saves (`/u/{uid}`) can't be listed at build time,
// so they still open through 404.html.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'

const app = readFileSync('dist/index.html', 'utf8')
const [canonical, site] = app.match(/<link rel="canonical" href="([^"]+)" \/>/) ?? []
if (!canonical) throw new Error('dist/index.html has no canonical link to point at each page')

const { duelists, tournaments } = JSON.parse(readFileSync('dist/research/emulator.json', 'utf8'))

function write(route, html) {
  const file = `dist/${route}.html`
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, html)
}

/** A page of its own: index.html's canonical is the home page, which would fold this one into it. */
function writePage(route, extra = '') {
  write(route, app.replace(canonical, `<link rel="canonical" href="${site}${route}" />${extra}`))
}

// No canonical: a save isn't a copy of the home page, and phones may share the canonical's address.
write('404', app.replace(canonical, ''))
// The dashboard is what the home page opens, so it keeps the home page's canonical.
// `research/index` answers /research/, where Pages used to redirect /research.
for (const page of ['research', 'research/index']) write(page, app)
// Keep in step with the routes in src/App.tsx. `roster` is for a save's owner only.
for (const page of ['research/duelists', 'research/tournaments', 'research/research', 'research/data']) writePage(page)
for (const d of duelists) writePage(`research/duelists/${d.id}`)
// Over a thousand near-identical brackets: open to links, kept out of search results.
for (const t of tournaments) writePage(`research/tournaments/${t.id}`, '\n    <meta name="robots" content="noindex" />')

console.log(`static routes: ${duelists.length} duelists, ${tournaments.length} tournaments`)
