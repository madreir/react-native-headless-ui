import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { base, groups, guides, registry, repository, slug } from './catalog.mjs'
import { translations } from './translations.mjs'
import { buildGuide } from './guides.mjs'
import { readProperties, propertyTable } from './properties.mjs'

const properties = readProperties(registry.items)

const source = new URL('./src/content/docs/', import.meta.url)
const russian = await readFile(new URL('../public/components.ru.md', import.meta.url), 'utf8')
const summaries = new Map(Array.from(russian.matchAll(/^\| \[\x60([^\x60]+)\x60\]\([^)]+\) \| ([^|]+?) \|/gm), m => [m[1], m[2]]))
const mark = String.fromCharCode(96)
const code = (name) => mark + name + mark
const fence = (lang, body) => [mark.repeat(3) + lang, body.trimEnd(), mark.repeat(3)].join('\n')
const link = (label, href) => '[' + label + '](' + href + ')'
const list = (items) => items.map(code).join(', ')
const ref = (id) => registry.items.find((item) => item.id === id)
const routes = new Set()
const sourceAt = repository + '/blob/v' + registry.version + '/'
const release = repository + '/releases/tag/v' + registry.version
const variants = {
  presence: 'reanimated/motion', 'press-feedback': 'reanimated/motion',
  skeleton: 'reanimated/motion', 'hold-to-confirm': 'reanimated/motion',
  'collapsible-header': 'reanimated/motion', parallax: 'reanimated/motion',
  'scroll-progress': 'reanimated/motion', carousel: 'reanimated/motion',
  tabs: 'reanimated/motion', drawer: 'reanimated/drawer', 'reanimated/drawer': 'drawer',
  parts: 'reanimated', reanimated: 'parts', 'reanimated/motion': 'reanimated',
}
for (const item of registry.items) {
  if (!summaries.has(item.name) || !translations[item.id] || !groups.some(([key]) => item.group === key)) {
    throw new Error('Missing translation or group for ' + item.id)
  }
}
await rm(source, { recursive: true, force: true })

for (const [language, prefix] of ['', 'ru/', 'de/'].entries()) {
  const t = (...choices) => choices[language]
  const url = (id) => base + '/' + prefix + (id ? id + '/' : '')
  const guideLink = (id) => link(guides.find(([key]) => key === id)[language + 1], url(id))
  const component = (id, label = ref(id).name) => link(label, url(slug(id)))
  const root = new URL(prefix || './', source)
  await mkdir(new URL('components/', root), { recursive: true })
  const summary = (item) => t(item.summary, summaries.get(item.name), translations[item.id][0])
  const write = async (id, title, description, body, mdx = false) => {
    const route = prefix + id
    if (routes.has(route)) throw new Error('Duplicate route ' + route)
    routes.add(route)
    const page = ['---', 'title: ' + JSON.stringify(title), 'description: ' + JSON.stringify(description),
      '---', ...body.filter(Boolean)].join('\n\n') + '\n'
    await writeFile(new URL((id || 'index') + (mdx ? '.mdx' : '.md'), root), page)
  }

  for (const [id, ...labels] of guides) {
    const title = labels[language]
    if (id === 'components') {
      const description = t('Find a component, its subpath and a typed example.', 'Найдите компонент, путь импорта и пример на TypeScript.', 'Finde die Komponente, ihren Importpfad und ein TypeScript-Beispiel.')
      const body = [description + ' ' + t(
        'Each page lists the optional packages and the parts you can replace.',
        'На каждой странице указаны дополнительные пакеты и части, которые можно заменить.',
        'Jede Seite nennt die optionalen Pakete und die austauschbaren Teile.')]
      for (const group of groups) {
        const items = registry.items.filter(item => item.group === group[0])
        body.push('## ' + group[language + 1],
          items.map(item => '- **' + component(item.id) + '** — ' + summary(item)).join('\n'))
      }
      await write(id, title, description, body)
    } else {
      const body = buildGuide(id, { t, code, fence, link, url, guideLink, component, ref, sourceAt, release, base, registry })
      await write(id, title, body.description, body.content, id === '')
    }
  }

  for (const item of registry.items) {
    const { id, name, peers, parts } = item
    const deps = peers.length ? peers.map(p => code(p + ' ' + registry.peerDependencies[p])).join(', ')
      : t('React and React Native only.', 'Достаточно React и React Native.', 'React und React Native genügen.')
    const body = [
      summary(item),
      t(item.guide, ...translations[id].slice(1)).replace(/\b[a-z]+[A-Z][a-zA-Z]*\b/g, code),
      '## ' + t('Import and setup', 'Импорт и зависимости', 'Import und Einrichtung'),
      fence('ts', 'import { ' + name + " } from '" + item.path + "'"),
      '**' + t('Dependencies', 'Зависимости', 'Abhängigkeiten') + '** · ' + deps,
      peers.length && guideLink('motion'),
      '## ' + t('Example', 'Пример', 'Beispiel'),
      fence('tsx', item.example),
    ]
    if (item.hookExample) body.push('## ' + t('Custom view with ', 'Своя разметка с ', 'Eigene Ansicht mit ') + item.hook, fence('tsx', item.hookExample))
    if (parts.length) body.push(
      '## ' + t('Parts', 'Части компонента', 'Austauschbare Teile'),
      t('Use these keys in ', 'Передайте эти ключи в ', 'Verwende diese Schlüssel in ') + component('parts') + ' ' +
        t('or ', 'или ', 'oder ') + component('reanimated', 'AnimatedParts') + '.',
      list(parts),
    )
    if (variants[id]) body.push(t('Related API', 'Связанный API', 'Passende API') + ' · ' + component(variants[id], ref(variants[id]).path))
    const types = registry.definitions[item.typeModules[0]]
    if (!types) throw new Error('Missing declaration for ' + id)
    const props = properties.get(id)
    if (props.length) body.push(
      '## ' + t('Properties', 'Свойства', 'Eigenschaften'),
      t('Optional properties end in `?`. Common native attributes are omitted.',
        'Знак `?` отмечает необязательные свойства. Общие нативные атрибуты опущены.',
        'Optionale Eigenschaften enden mit `?`. Allgemeine native Attribute sind ausgelassen.'),
      propertyTable(props, t))
    body.push('## API', list(item.exports),
      item.typeExports.length && '**' + t('Types', 'Типы', 'Typen') + '** · ' + list(item.typeExports),
      '<details><summary>' + t('TypeScript declaration', 'Объявление TypeScript', 'TypeScript-Deklaration') + '</summary>',
      fence('ts', types), '</details>',
      [guideLink('parts'), guideLink('accessibility'), link(t('Source examples', 'Исходный код примеров', 'Quellcode der Beispiele'), sourceAt + 'examples/recipes.tsx')].join(' · '))
    await write(slug(id), name, summary(item), body)
  }
}
console.log('Generated ' + routes.size + ' pages from ' + registry.items.length + ' public modules.')
