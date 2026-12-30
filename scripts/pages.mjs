import { cp, readFile, readdir, writeFile } from 'node:fs/promises'
import { base, guides, registry, repository, slug } from '../docs/guide/catalog.mjs'

const site = new URL('../docs/guide/dist/', import.meta.url)
const playground = new URL('playground/', site)
const markdown = new URL('../docs/public/', import.meta.url)

// Starlight changes the pathname and keeps the fragment on a language switch.
// The generator emits the same sections in the same order for each locale.
// Keep translated links working in all three languages, even without JavaScript.
const heading = /<h2 id="([\p{L}\p{N}-]+)">/gu
const previousAlias = /<span class="section-alias" id="[\p{L}\p{N}-]+" aria-hidden="true"><\/span>/gu
const routes = [...guides.map(([id]) => id), ...registry.items.map(({ id }) => slug(id))]
for (const route of routes) {
  const pages = await Promise.all(['', 'ru/', 'de/'].map(async prefix => {
    const url = new URL(prefix + (route ? route + '/' : '') + 'index.html', site)
    const html = (await readFile(url, 'utf8')).replace(previousAlias, '')
    return { url, html, headings: Array.from(html.matchAll(heading), match => match[1]) }
  }))
  const count = pages[0].headings.length
  if (!count || pages.some(page => page.headings.length !== count)) {
    throw new Error('Unmatched translations for section links in ' + route)
  }
  for (const { url, html } of pages) {
    let section = 0
    const output = html.replace(heading, (tag, id) => {
      const aliases = new Set(pages.map(page => page.headings[section]))
      section++
      aliases.delete(id)
      return tag + Array.from(aliases, alias =>
        '<span class="section-alias" id="' + alias + '" aria-hidden="true"></span>').join('')
    })
    await writeFile(url, output)
  }
}

await cp(new URL('../docs/dist/', import.meta.url), playground, { recursive: true })
for (const name of await readdir(markdown)) {
  if (!/\.(md|txt)$/.test(name)) continue
  const body = (await readFile(new URL(name, markdown), 'utf8'))
    .replaceAll('](../../', '](' + repository + '/blob/v' + registry.version + '/')
  await writeFile(new URL(name, playground), body)
  await writeFile(new URL(name, site), body.replaceAll('](./#', '](./playground/#'))
}
await writeFile(new URL('.nojekyll', site), '')
await writeFile(new URL('robots.txt', site), 'User-agent: *\nAllow: /\nSitemap: https://madreir.github.io' + base + '/sitemap-index.xml\n')
