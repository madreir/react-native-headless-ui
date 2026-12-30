import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import ts from 'typescript'
import pkg from '../package.json' with { type: 'json' }
import { registry } from '../packages/mcp/src/catalog.mjs'

const root = new URL('../', import.meta.url)
const dist = new URL('dist/', root)
const modules = new Map()

// Inspect both the JavaScript Metro loads and the declarations TypeScript
// follows. A type-only import can accidentally require an animation peer.
function inspect(url, seen = new Set(), external = new Set()) {
  if (seen.has(url.href)) return
  seen.add(url.href)
  assert.ok(url.href.startsWith(dist.href), 'Source outside the package: ' + url.pathname)
  const types = url.pathname.endsWith('.d.ts')
  if (!modules.has(url.href)) {
    const source = readFileSync(url, 'utf8')
    const imports = ts.preProcessFile(source, true, true).importedFiles.map((ref) => ref.fileName)
    modules.set(url.href, { source, imports, types })
  }
  for (const path of modules.get(url.href).imports) {
    if (path.startsWith('.')) {
      const file = types ? path.replace(/\.js$/, '.d.ts') : path
      inspect(new URL(file, url), seen, external)
    } else {
      const parts = path.split('/')
      external.add(path.startsWith('@') ? parts.slice(0, 2).join('/') : parts[0])
    }
  }
  return external
}

const entries = registry.items.map(({ id, peers }) => {
  const paths = pkg.exports['./' + id]
  return { id, peers, runtime: inspect(new URL(paths.default, root)), types: inspect(new URL(paths.types, root)) }
})

test('the core package has only React and React Native as required dependencies', () => {
  assert.deepEqual(Object.keys(pkg.dependencies ?? {}), [])
  const required = Object.keys(pkg.peerDependencies).filter((peer) => !pkg.peerDependenciesMeta[peer]?.optional)
  assert.deepEqual(required.sort(), ['react', 'react-native'])
  for (const { id, types, runtime } of entries) {
    for (const peer of new Set([...types, ...runtime])) {
      assert.ok(Object.hasOwn(pkg.peerDependencies, peer), id + ' imports an undeclared package: ' + peer)
    }
  }
})

test('each MCP setup covers the entire module graph including type-only dependencies', () => {
  for (const { id, peers, types, runtime } of entries) {
    const allowed = new Set(['react', 'react-native', ...peers])
    for (const dependency of types) assert.ok(allowed.has(dependency), id + ' types need ' + dependency)
    for (const dependency of runtime) assert.ok(allowed.has(dependency), id + ' needs ' + dependency)
  }
})

test('core views leave literal palette and typography choices to the consumer', () => {
  // Invisible native inputs keep their own text transparent under custom cells.
  const paint = /^(color|[a-zA-Z]+Color|fontFamily|fontWeight|fontSize|fontStyle)$/
  for (const [file, { source, types }] of modules) {
    if (types) continue
    const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true)
    function check(node) {
      if (ts.isPropertyAssignment(node) && paint.test(node.name.text) && ts.isLiteralExpression(node.initializer)) {
        const location = tree.getLineAndCharacterOfPosition(node.getStart(tree))
        assert.equal(node.initializer.text, 'transparent', file.split('/dist/').at(-1) + ':' + (location.line + 1))
      }
      ts.forEachChild(node, check)
    }
    check(tree)
  }
})

test('all declared part names are live and every family has a styling and motion route', () => {
  const declaration = readFileSync(new URL('internal/part-names.d.ts', dist), 'utf8')
  const names = [...declaration.matchAll(/'([A-Za-z]+\.[A-Za-z]+)'/g)].map((match) => match[1])
  const live = new Set(registry.items.flatMap((item) => item.parts))
  assert.equal(names.length, live.size)
  assert.deepEqual(names.sort(), [...live].sort())
  const components = registry.items.filter(({ kind }) => kind === 'component')
  const ownViews = ['color-picker', 'countdown', 'form']
  const alternatives = { presence: 'ReanimatedPresence', parallax: 'ReanimatedParallax' }
  const motion = registry.items.find(({ id }) => id === 'reanimated/motion')
  for (const { id, parts } of components) {
    if (ownViews.includes(id)) {
      const file = readFileSync(new URL(id + '.js', dist), 'utf8')
      assert.match(file, /children\(/, id + ' must delegate rendering')
    } else if (Object.hasOwn(alternatives, id)) {
      assert.ok(motion.exports.includes(alternatives[id]))
    } else {
      assert.ok(parts.length, id + ' needs named native parts')
    }
  }
  assert.equal(components.length, 64)
  for (const name of ['ReanimatedSkeleton', 'ReanimatedPressFeedback', 'ReanimatedCollapsibleHeader',
    'ReanimatedTabIndicator', 'useReanimatedCarousel', 'useReanimatedHold', 'useReanimatedScrollProgress']) {
    assert.ok(motion.exports.includes(name), name)
  }
  assert.ok(registry.items.find(({ id }) => id === 'reanimated/drawer').parts.includes('Drawer.panel'))
})
