import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { base, guides, registry, slug } from '../docs/guide/catalog.mjs'

const root = new URL('../docs/guide/dist/', import.meta.url)
const host = 'https://madreir.github.io'
const read = (file) => readFileSync(new URL(file, root), 'utf8')
const search = JSON.parse(read('pagefind/pagefind-entry.json'))
const paths = [...guides.map(([id]) => id), ...registry.items.map(({ id }) => slug(id))]
const seen = new Set()
const ids = new Map()
const sections = new Map()
const packages = new Map([['', ''], ['mcp', '-mcp'], ['migration', '-liquid-glass']])
const problems = new Set()
const links = []
for (const language of ['en', 'ru', 'de']) {
  assert.equal(search.languages[language].page_count, paths.length, 'Search index for ' + language)
  const searchLabels = language === 'en' ? {} : JSON.parse(readFileSync(
    new URL('../docs/guide/src/content/i18n/' + language + '.json', import.meta.url), 'utf8'))
  for (const id of paths) {
    const path = (language === 'en' ? '' : language + '/') + (id ? id + '/' : '')
    const address = host + base + '/' + path
    const source = read(path + 'index.html')
    assert.ok(source.includes('lang="' + language + '"'), path)
    assert.ok(source.includes('rel="canonical" href="' + address + '"'), 'Canonical URL ' + path)
    assert.ok(!source.includes('>undefined</p>') && !source.includes('localhost:'), path)
    if (language !== 'en') {
      const translations = source.match(/<site-search [^>]*data-translations="([^"]+)"/)
      assert.ok(translations, 'Search translations on ' + path)
      const labels = JSON.parse(translations[1].replaceAll('&quot;', '"'))
      for (const [key, label] of Object.entries(searchLabels)) {
        assert.equal(labels[key.replace('pagefind.', '')], label, key + ' on ' + path)
      }
    }
    const visible = source.replace(/<[^>]+>/g, '')
    assert.doesNotMatch(visible, /\.tgz|npm (ci|pack)\b|\/releases\/download\/|\d+\.\d+\.\d+-rc\.|from ['"]react-native-headless-ui/, path)
    if (packages.has(id)) {
      const name = registry.name + packages.get(id)
      assert.ok(visible.includes('npm install ' + name), 'npm install command on ' + path)
      assert.ok(source.includes('https://www.npmjs.com/package/' + name), 'npm link on ' + path)
      if (id === 'mcp') assert.ok(visible.includes(name + '@' + registry.version), 'npx version on ' + path)
    }
    const translated = Array.from(source.matchAll(/<h2 id="(?!starlight__)([^"]+)">([\s\S]*?)<\/h2>/g), match =>
      [match[1], ...Array.from(match[2].matchAll(/class="section-alias" id="([^"]+)"/g), alias => alias[1])].sort())
    assert.ok(translated.length, 'No sections in ' + path)
    assert.equal(new Set(translated.flat()).size, translated.flat().length, 'Duplicate section in ' + path)
    if (language === 'en') sections.set(id, translated)
    else assert.deepEqual(translated, sections.get(id), 'Translated links in ' + path)
    if (id === 'motion') {
      const motion = registry.items.find(item => item.id === 'reanimated/motion')
      for (const name of motion.exports) assert.ok(source.includes(name), 'Example for ' + name)
    }
    const item = registry.items.find((entry) => id === slug(entry.id))
    if (item) {
      assert.ok(source.includes(item.path), 'Import ' + item.path)
      if (item.id === 'reanimated/drawer') {
        for (const prop of ['progress?', 'onOpenChange?', 'side?']) {
          assert.ok(source.includes('<code>' + prop + '</code>'), 'Missing drawer property ' + prop)
        }
      }
      if (item.id === 'parts') assert.ok(source.includes('<code>components?</code>'))
      assert.ok(!source.includes('/Users/'), 'Private path in ' + path)
      for (const name of item.parts) assert.ok(source.includes(name), 'Missing ' + name)
    }
    for (const [, href] of source.matchAll(/\b(?:href|src)="([^"]+)"/g)) {
      const url = new URL(href, address)
      if (url.origin === host) links.push([url, path])
    }
    ids.set(path, new Set(Array.from(source.matchAll(/\bid="([^"]+)"/g), match => match[1])))
  }
}
for (const [url, from] of links) {
  if (seen.has(url.href)) continue
  seen.add(url.href)
  const target = decodeURIComponent(url.pathname.slice(base.length + 1))
  const file = target === '' || target.endsWith('/') ? target + 'index.html' : target
  if (!url.pathname.startsWith(base + '/') || !existsSync(new URL(file, root))) {
    problems.add(from + ' → ' + url.pathname)
  } else if (url.hash && ids.has(target) && !ids.get(target).has(decodeURIComponent(url.hash.slice(1)))) {
    problems.add(from + ' → ' + url.pathname + url.hash)
  }
}
for (const file of ['.nojekyll', 'playground/index.html', 'sitemap-index.xml', 'components.md', 'components.ru.md', 'api.md', 'mcp.md', 'llms.txt']) {
  assert.ok(existsSync(new URL(file, root)), file)
}
assert.ok(read('llms.txt').includes('](./playground/#examples)'))
assert.equal(problems.size, 0, Array.from(problems).slice(0, 8).join('\n'))
console.log(ids.size + ' pages, ' + seen.size + ' internal links and 3 language indexes verified.')
