import { readFileSync } from 'node:fs'
import { createCatalogSearch } from './search.generated.mjs'

export const registry = JSON.parse(readFileSync(new URL('../registry.json', import.meta.url), 'utf8'))
const { items, name, peerDependencies, definitions } = registry
const lower = (text) => text.toLowerCase().trim()
const compact = (text) => lower(text).replace(/[-/\s_]+/g, '')
const unprefix = (text) => lower(text).startsWith(name + '/') ? lower(text).slice(name.length + 1) : lower(text)
export const groups = [...new Set(items.map((entry) => entry.group))]
const search = createCatalogSearch(items.map((item) => ({ ...item, symbols: [...item.exports, ...item.typeExports] })))

export function findEntry(input) {
  const id = unprefix(input)
  return items.find((item) => item.id === id || lower(item.name) === id)
    ?? items.find((item) => compact(item.id) === compact(id))
    ?? items.find((item) => [...item.exports, ...item.typeExports].some((entry) => entry !== 'default' && lower(entry) === id))
}

export function summary({ id, name, group, kind, path, summary, peers, hook }) {
  return { id, name, group, kind, path, summary, peers, ...(hook ? { hook } : {}) }
}

export function matches({ query = '', group, coreOnly, limit = items.length }) {
  const found = search(query).filter((item) => (!group || lower(group) === lower(item.group)) && (!coreOnly || !item.peers.length))
  return { total: found.length, items: found.slice(0, limit).map(summary) }
}

export function detail(entry, { name, includeTypes = true, includeExample = true } = {}) {
  const result = {
    ...summary(entry), exports: entry.exports, typeExports: entry.typeExports, guide: entry.guide, parts: entry.parts,
    demoUrl: registry.demoScheme + '://component/' + entry.id,
  }
  if (includeExample) {
    const hook = entry.hook && name && unprefix(name) === lower(entry.hook)
    result.example = hook ? entry.hookExample : entry.example
    result.exampleUrl = registry.demoScheme + (hook ? '://hook/' : '://code/') + entry.id
  }
  if (includeTypes) {
    result.types = definitions[entry.typeModules[0]]
    if (entry.typeModules.length > 1) {
      result.relatedTypes = Object.fromEntries(entry.typeModules.slice(1).map((id) => [id, definitions[id]]))
    }
  }
  return result
}

export function setup(entries, requested) {
  const peers = [...new Set(entries.flatMap((entry) => entry.peers))]
  const imports = new Map()
  entries.forEach((entry, index) => {
    const parts = imports.get(entry.path) ?? new Set()
    const target = unprefix(requested[index])
    const type = entry.typeExports.find((symbol) => lower(symbol) === target)
    const value = entry.exports.find((symbol) => lower(symbol) === target)
    parts.add(type ? 'type ' + type : value ?? entry.name)
    imports.set(entry.path, parts)
  })
  const steps = [
    'Use React Native on iOS or Android. Build the core tarball in the checkout with npm ci and npm pack.',
    'Install the resulting ' + name + '-' + registry.version + '.tgz from your app. Use the exact subpath for each feature.',
    'Supply styles, icons, localized text and safe area insets in your app.',
  ]
  if (peers.includes('react-native-reanimated')) {
    steps.push('Use the New Architecture. For Expo, use npx expo install ' + peers.join(' ') +
      '. For React Native CLI, configure react-native-worklets/plugin last in Babel and rebuild the native app.')
  }
  if (peers.includes('react-native-gesture-handler')) steps.push('Wrap gesture surfaces in GestureHandlerRootView, including inside native modals.')
  return {
    version: registry.version, steps,
    imports: [...imports].map(([path, parts]) => 'import { ' + [...parts].join(', ') + " } from '" + path + "'"),
    peers: Object.fromEntries(['react', 'react-native', ...peers].map((peer) => [peer, peerDependencies[peer]])),
  }
}

export function validateImports(imports) {
  const results = imports.map(({ path, symbols = [], types = [] }) => {
    const item = items.find((entry) => entry.path === path)
    const unknown = symbols.filter((symbol) => !item?.exports.includes(symbol))
    const unknownTypes = types.filter((symbol) => !item?.typeExports.includes(symbol))
    const suggestions = [...new Set([...unknown, ...unknownTypes].map((symbol) => findEntry(symbol)?.path).filter(Boolean))]
    return { path, valid: Boolean(item) && !unknown.length && !unknownTypes.length, unknown, unknownTypes, suggestions }
  })
  return { valid: results.every((result) => result.valid), results }
}
