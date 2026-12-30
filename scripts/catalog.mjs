import assert from 'node:assert/strict'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

const root = fileURLToPath(new URL('../', import.meta.url))
const read = (file) => readFileSync(resolve(root, file), 'utf8')
const json = (file) => JSON.parse(read(file))
const pkg = json('package.json')
const catalog = json('examples/catalog.json')
const recipes = ts.createSourceFile('recipes.tsx', read('examples/recipes.tsx'), ts.ScriptTarget.Latest, true)
const functions = recipes.statements.filter(ts.isFunctionDeclaration)
const imports = recipes.statements.filter(ts.isImportDeclaration)

assert.deepEqual(catalog.map(({ id }) => './' + id).sort(), Object.keys(pkg.exports).sort(), 'Catalog and package exports differ')
assert.equal(functions.length, catalog.length + catalog.filter((entry) => entry.hook).length,
  'Expected one example per catalog entry plus each optional hook example')
assert.equal(new Set(catalog.map(({ name }) => name)).size, catalog.length)

function recipe(id, hook) {
  const stem = id.split(/[-/]/).map((word) => word[0].toUpperCase() + word.slice(1)).join('')
  const name = stem + (hook ? 'HookRecipe' : 'Recipe')
  const fn = functions.find((declaration) => declaration.name.text === name)
  assert.ok(fn, 'Missing ' + name)
  const used = new Set()
  function visit(node) {
    if (ts.isIdentifier(node) && !(ts.isPropertyAccessExpression(node.parent) && node.parent.name === node)) used.add(node.text)
    ts.forEachChild(node, visit)
  }
  visit(fn)
  if (hook) assert.ok(used.has(hook), name + ' must use ' + hook)
  const lines = []
  for (const statement of imports) {
    const { name, namedBindings } = statement.importClause
    const bindings = []
    if (name && used.has(name.text)) bindings.push(name.text)
    const members = namedBindings?.elements.filter((element) => used.has(element.name.text))
    if (members?.length) bindings.push('{ ' + members.map((element) => element.getText()).join(', ') + ' }')
    if (bindings.length) lines.push('import ' + bindings.join(', ') + ' from ' + statement.moduleSpecifier.getText())
  }
  assert.ok(lines.some((line) => line.endsWith("'" + pkg.name + '/' + id + "'")), 'Recipe must use its own entry ' + id)
  return lines.join('\n') + '\n\n' + fn.getText()
}

const definitions = {}
function inspect(entry) {
  const entryKey = relative(join(root, 'dist'), entry).replaceAll('\\', '/').replace(/\.js$/, '')
  const names = new Set()
  const dependencies = new Set()
  const modules = new Set()
  const parts = new Set()
  function scan(path) {
    const key = relative(join(root, 'dist'), path).replaceAll('\\', '/').replace(/\.js$/, '')
    if (modules.has(key)) return
    modules.add(key)
    definitions[key] = read(path.slice(0, -3) + '.d.ts').trim()
    const file = ts.createSourceFile(path, read(path), ts.ScriptTarget.Latest, true)
    // Include shared pieces used by composed controls, e.g. DateRangePicker
    // renders CalendarGrid. Read emitted JSX calls so stale names break CI.
    function visit(node) {
      if (ts.isCallExpression(node) && node.expression.getText(file) === 'createPart') {
        parts.add(node.arguments[0].text)
      }
      if (ts.isPropertyAssignment(node) && node.name.getText(file) === 'part' && ts.isStringLiteral(node.initializer)) {
        parts.add(node.initializer.text)
      }
      ts.forEachChild(node, visit)
    }
    visit(file)
    if (key === 'pressable' && key === entryKey) parts.add('Pressable.root')
    for (const statement of file.statements) {
      if (ts.isExportDeclaration(statement) || ts.isImportDeclaration(statement)) {
        const source = statement.moduleSpecifier?.text
        if (source?.startsWith('.')) scan(resolve(dirname(path), source))
        else if (source) dependencies.add(source.split('/')[0])
      }
      if (path !== entry) continue
      if (ts.isExportDeclaration(statement)) {
        for (const member of statement.exportClause?.elements ?? []) names.add(member.name.text)
      } else if (statement.modifiers?.some(({ kind }) => kind === ts.SyntaxKind.ExportKeyword)) {
        if (statement.name) names.add(statement.name.text)
        if (ts.isVariableStatement(statement)) {
          for (const item of statement.declarationList.declarations) names.add(item.name.getText())
        }
      }
    }
  }
  scan(entry)
  if (dependencies.has('react-native-gesture-handler')) dependencies.add('react-native-reanimated')
  if (dependencies.has('react-native-reanimated')) dependencies.add('react-native-worklets')
  const peers = Object.keys(pkg.peerDependenciesMeta).filter((peer) => dependencies.has(peer))
  return { exports: [...names], peers, modules: [...modules], parts: [...parts].sort() }
}

const items = catalog.map((info) => {
  const path = pkg.exports['./' + info.id]
  const api = inspect(resolve(root, path.default))
  assert.ok(api.exports.includes(info.name), 'Missing public export ' + info.name)
  if (info.hook) assert.ok(api.exports.includes(info.hook), 'Missing public export ' + info.hook)
  return { ...info, ...api, path: pkg.name + '/' + info.id, example: recipe(info.id),
    hookExample: info.hook ? recipe(info.id, info.hook) : undefined }
})
// Traverse declarations separately. Type-only dependencies are erased from the Metro graph.
function typeGraph(key, visited) {
  if (visited.has(key)) return
  visited.add(key)
  definitions[key] ??= read(join('dist', key + '.d.ts')).trim()
  for (const [, source] of definitions[key].matchAll(/(?:from\s+|import\()['"](\.[^'"]+)\.js['"]/g)) {
    const dep = join(dirname(key), source).replaceAll('\\', '/')
    typeGraph(dep, visited)
  }
}
for (const item of items) {
  const entry = item.modules[0]
  const visited = new Set()
  typeGraph(entry, visited)
  item.typeModules = [...visited]
  const declarations = ts.createSourceFile(entry + '.d.ts', definitions[entry], ts.ScriptTarget.Latest, true)
  const names = new Set()
  for (const statement of declarations.statements) {
    if (ts.isExportDeclaration(statement)) {
      for (const element of statement.exportClause?.elements ?? []) {
        if (statement.isTypeOnly || element.isTypeOnly) names.add(element.name.text)
      }
    } else if (statement.modifiers?.some(({ kind }) => kind === ts.SyntaxKind.ExportKeyword) &&
      (ts.isInterfaceDeclaration(statement) || ts.isTypeAliasDeclaration(statement))) {
      names.add(statement.name.text)
    }
  }
  item.typeExports = [...names]
}

function emit(path, value) {
  const destination = join(root, path)
  if (existsSync(destination) && read(destination) === value) return
  if (process.argv.includes('--check')) throw new Error('Outdated ' + path + '. Run npm run catalog')
  writeFileSync(destination, value)
}

const registry = {
  name: pkg.name, version: pkg.version, demoScheme: json('example/app.json').expo.scheme,
  peerDependencies: pkg.peerDependencies, items, definitions,
}
emit('packages/mcp/registry.json', JSON.stringify(registry, null, 2) + '\n')
emit('packages/mcp/src/search.generated.mjs', ts.transpileModule(read('examples/catalog-search.ts'), {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
}).outputText)
const mobile = items.map(({ id, example, hookExample, exports, typeExports }) =>
  [id, { code: example, hookCode: hookExample ?? null, symbols: [...exports, ...typeExports] }])
emit('example/src/recipes.generated.json', JSON.stringify(Object.fromEntries(mobile), null, 2) + '\n')

if (process.argv.includes('--docs')) {
  const count = items.filter(({ kind }) => kind === 'component').length
  const groups = [...new Set(items.map(({ group }) => group))]
  const lines = [
    '# React Native component recipes', '',
    '<!-- Generated by npm run catalog from examples/catalog.json, examples/recipes.tsx and the built package. -->', '',
    'The core library covers ' + count + ' component families. This guide also includes adapters, hooks and Reanimated integrations. ' +
      'Every example uses a public import path and can be copied into a TSX file. Supply your own styles and localized labels.', '',
    '```sh', 'npm install ' + pkg.name, '```', '',
    'See the [setup guide](api.md#setup) before using animations and gestures. Gesture components need a GestureHandlerRootView. ' +
      'For additional detail, open the matching TypeScript declaration or ask the [local MCP server](mcp.md).', '',
  ]
  const llms = [
    '# ' + pkg.name, '',
    '> Unstyled React Native components for iOS and Android. Use named imports from the exact package subpath. No global theme or umbrella import.', '',
    'Install with `npm install ' + pkg.name + '`.', '',
    '- [API and integration guide](./api.md)',
    '- [Interactive examples](./#examples)',
    '- [Consumer recipes](./components.md)',
    '- [MCP configuration](./mcp.md)', '',
  ]
  for (const group of groups) {
    const entries = items.filter((item) => item.group === group)
    lines.push('**' + group + '**', '', entries.map(({ name }) => '[' + name + '](#' + name.toLowerCase() + ')').join(' · '), '')
    llms.push('## ' + group, '')
    for (const { name, path, summary } of entries) llms.push('- [' + name + '](./components.md#' + name.toLowerCase() + ') — ' + path + '. ' + summary)
    llms.push('')
  }
  for (const item of items) {
    const values = item.exports.filter((name) => name !== 'default')
    const symbols = (names) => names.map((name) => '`' + name + '`').join(', ')
    lines.push('## ' + item.name, '', item.summary + ' ' + item.guide, '',
      'Import from `' + item.path + '`. ' + (item.peers.length ? 'Additional peers include ' + symbols(item.peers) + '.' : 'Requires only React and React Native.'),
      '', '- Named exports include ' + symbols(values) + '.',
      ...(item.parts.length ? ['- Named parts in this module and its dependencies include ' + symbols(item.parts) + '.'] : []),
      ...(item.typeExports.length ? ['- Use `import type` for ' + symbols(item.typeExports) + '.'] : []),
      '', '```tsx', item.example, '```', '')
    if (item.hookExample) {
      lines.push('### ' + item.hook, '', 'Bring your own native components with `' + item.hook + '`.',
        '', '```tsx', item.hookExample, '```', '')
    }
  }
  emit('docs/public/components.md', lines.join('\n'))
  emit('docs/public/llms.txt', llms.join('\n'))
}
