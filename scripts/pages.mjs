import { cp, readFile, readdir, writeFile } from 'node:fs/promises'
import { base, registry, repository } from '../docs/guide/catalog.mjs'

const site = new URL('../docs/guide/dist/', import.meta.url)
const playground = new URL('playground/', site)
const markdown = new URL('../docs/public/', import.meta.url)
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
