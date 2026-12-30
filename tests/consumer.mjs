import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Client } from '@modelcontextprotocol/client'
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio'
import ts from 'typescript'

const root = fileURLToPath(new URL('../', import.meta.url))
const fixture = realpathSync(mkdtempSync(join(tmpdir(), 'headless-ui-consumer-')))
const installed = join(fixture, 'node_modules')
const json = (file) => JSON.parse(readFileSync(file, 'utf8'))
const { name, exports: paths } = json(join(root, 'package.json'))
const minimum = process.argv.includes('--minimum')
const bundle = process.argv.includes('--metro')
const install = ['install', '--save-exact', '--prefer-offline', '--ignore-scripts', '--no-fund', '--no-audit']
const lowerBounds = {
  react: '19.0.0', 'react-native': '0.79.0', '@types/react': '19.0.12',
  'react-native-gesture-handler': '2.28.0', 'react-native-reanimated': '4.0.0', 'react-native-worklets': '0.4.0',
}
const version = (pkg) => minimum ? lowerBounds[pkg] : json(join(root, 'node_modules', pkg, 'package.json')).version
const run = (command, args, cwd = root) => execFileSync(command, args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] })

try {
  const packed = [root, join(root, 'packages/mcp')].map((dir) =>
    JSON.parse(run('npm', ['pack', '--ignore-scripts', '--json', '--pack-destination', fixture], dir))[0])
  assert.ok(packed[0].files.every(({ path }) => /^(dist\/|package\.json|README\.md|LICENSE)/.test(path)))
  assert.ok(packed[1].files.some(({ path }) => path === 'registry.json'))
  assert.ok(packed[1].files.some(({ path }) => path === 'src/search.generated.mjs'))
  // Start with an ordinary RN application, then add both archives under strict
  // peer resolution. No dependency is symlinked to the library checkout.
  const dependencies = Object.fromEntries(['react', 'react-native', '@types/react'].map((pkg) => [pkg, version(pkg)]))
  if (bundle) {
    dependencies['@babel/core'] = json(join(root, 'node_modules/@babel/core/package.json')).version
    for (const pkg of ['@react-native/babel-preset', '@react-native/metro-config']) {
      dependencies[pkg] = version('react-native')
    }
    // Load the app's own Metro install and native preset, including on the oldest supported RN.
    copyFileSync(join(root, 'tests/consumer-bundle.mjs'), join(fixture, 'bundle.mjs'))
  }
  writeFileSync(join(fixture, 'package.json'), JSON.stringify({ private: true, type: 'module', dependencies }))
  run('npm', install, fixture)
  run('npm', [...install, '--strict-peer-deps', ...packed.map((item) => join(fixture, item.filename))], fixture)

  for (const entry of Object.values(paths)) {
    assert.ok(existsSync(join(installed, name, entry.default)), entry.default)
    assert.ok(existsSync(join(installed, name, entry.types)), entry.types)
  }
  for (const { path } of packed[0].files.filter((item) => item.path.endsWith('.d.ts'))) {
    const declaration = readFileSync(join(installed, name, path), 'utf8')
    assert.doesNotMatch(declaration, /react-native[^'"]*\/(?:lib\/typescript|src|Libraries)\//, path + ' leaked a private peer type')
  }
  const folder = join(fixture, 'recipes')
  mkdirSync(folder)
  const composed = join(folder, 'PassengerForm.tsx')
  copyFileSync(join(root, 'examples/PassengerForm.tsx'), composed)
  // The getting-started snippets ship inside the core archive. Compile them
  // against the same minimal peer set as a fresh application.
  const readme = readFileSync(join(installed, name, 'README.md'), 'utf8')
  const quickStarts = [...readme.matchAll(/^```tsx\r?\n([\s\S]*?)^```\s*$/gm)].map(([, code], index) => {
    const file = join(folder, 'quick-start-' + index + '.tsx')
    writeFileSync(file, code)
    return file
  })
  assert.ok(quickStarts.length >= 2, 'Expected both component and hook quick starts in the archive')
  const client = new Client({ name: 'consumer', version: '1' })
  const server = join(installed, 'react-native-headless-ui-mcp/src/server.mjs')
  const bin = join(installed, '.bin', 'headless-ui-mcp')
  const command = process.platform === 'win32' ? { command: process.execPath, args: [server] } : { command: bin }
  if (process.platform !== 'win32') assert.equal(realpathSync(bin), realpathSync(server))
  const recipes = []
  try {
    await client.connect(new StdioClientTransport({ ...command, cwd: fixture }))
    for (const key of Object.keys(paths)) {
      const result = await client.callTool({ name: 'get_component', arguments: { name: key.slice(2) } })
      const { id, path, example, hook, peers, exports, typeExports } = result.structuredContent
      assert.equal(path, name + '/' + key.slice(2))
      const file = join(folder, id.replaceAll('/', '-') + '.tsx')
      const files = [file]
      writeFileSync(file, example + '\n')
      if (hook) {
        const response = await client.callTool({ name: 'get_component', arguments: { name: hook } })
        const alternative = response.structuredContent
        assert.equal(alternative.id, id)
        assert.match(alternative.example, new RegExp('\\b' + hook + '(?:<[^>]+>)?\\('))
        const variant = join(folder, hook + '.tsx')
        writeFileSync(variant, alternative.example + '\n')
        files.push(variant)
      }
      // Paste the server's import statement exactly as an editor would.
      // The default alias is only addressable by path, not by the word "default".
      const symbols = exports.filter((value) => value !== 'default')
      const setup = await client.callTool({ name: 'get_setup', arguments: { names: [...symbols, ...typeExports] } })
      const { imports, peers: required } = setup.structuredContent
      assert.equal(imports.length, 1, path)
      assert.deepEqual(Object.keys(required).sort(), ['react', 'react-native', ...peers].sort(), path)
      const setupFile = join(fixture, 'imports-' + id.replaceAll('/', '-') + '.ts')
      const statements = [imports[0], 'export { ' + symbols.join(', ') + ' }']
      if (typeExports.length) statements.push('export type { ' + typeExports.join(', ') + ' }')
      writeFileSync(setupFile, statements.join('\n') + '\n')
      recipes.push({ path, files, peers, exports, typeExports, setupFile, declaration: join(installed, name, paths[key].types) })
    }
    const imports = recipes.map(({ path, exports, typeExports }) => ({ path, symbols: exports, types: typeExports }))
    const validation = await client.callTool({ name: 'validate_imports', arguments: { imports } })
    assert.equal(validation.structuredContent.valid, true)
  } finally {
    await client.close()
  }
  const compile = (entries, full) => {
    const files = [composed, ...quickStarts, ...entries.flatMap(({ files }) => files)]
    writeFileSync(join(fixture, 'tsconfig.json'), JSON.stringify({
      compilerOptions: {
        moduleResolution: 'Bundler', target: 'ES2022', module: 'ESNext', jsx: 'react-jsx', types: ['react'],
        strict: true, lib: ['ESNext'], verbatimModuleSyntax: true, skipLibCheck: true, noUnusedLocals: true, noEmit: true,
      }, files,
    }))
    try {
      run(process.execPath, [join(root, 'node_modules/typescript/bin/tsc'), '-p', 'tsconfig.json'], fixture)
    } catch (error) {
      console.error(error.stdout)
      throw error
    }
    if (bundle) {
      execFileSync(process.execPath, ['bundle.mjs', full ? 'full' : 'core'], {
        cwd: fixture, stdio: 'inherit',
      })
    }
    // The usual app build skips declaration checks. Check every reachable
    // declaration we publish directly against the consumer's installed peers.
    const config = ts.parseJsonConfigFileContent(json(join(fixture, 'tsconfig.json')), ts.sys, fixture, { skipLibCheck: false })
    const setups = entries.map(({ setupFile }) => setupFile)
    const program = ts.createProgram([...config.fileNames, ...setups], config.options)
    const dist = join(installed, name, 'dist').replaceAll('\\', '/') + '/'
    const own = program.getSourceFiles().filter((file) => file.fileName.startsWith(dist))
    assert.ok(own.length >= entries.length, 'Expected installed library declarations')
    const failures = [...own, ...setups.map((file) => program.getSourceFile(file))].flatMap((file) =>
      [...program.getSyntacticDiagnostics(file), ...program.getSemanticDiagnostics(file)])
    assert.equal(failures.length, 0, ts.formatDiagnostics(failures, {
      getCurrentDirectory: () => fixture, getCanonicalFileName: (file) => file, getNewLine: () => '\n',
    }))
    // Cross-check the MCP metadata against what an editor actually resolves
    // from installed declarations, including type-only and aliased exports.
    const checker = program.getTypeChecker()
    for (const { declaration, exports, typeExports } of entries) {
      const module = checker.getSymbolAtLocation(program.getSourceFile(declaration))
      const api = checker.getExportsOfModule(module)
      const names = api.map((symbol) => symbol.getName())
      assert.deepEqual(names.sort(), [...exports, ...typeExports].sort(), declaration)
      for (const symbol of api) {
        const target = symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol
        const expected = exports.includes(symbol.getName()) ? ts.SymbolFlags.Value : ts.SymbolFlags.Type
        assert.ok(target.flags & expected, declaration + ' ' + symbol.getName())
      }
    }
  }
  const simple = recipes.filter(({ peers }) => !peers.length)
  const optional = new Set(recipes.flatMap(({ peers }) => peers))
  for (const peer of optional) assert.equal(existsSync(join(installed, peer)), false, peer)
  compile(simple, false)
  run('npm', [...install, '--strict-peer-deps', ...Array.from(optional, (peer) => peer + '@' + version(peer))], fixture)
  run('npm', ['ls', '--depth=0'], fixture)
  for (const pkg of [...Object.keys(dependencies), ...optional]) {
    assert.equal(json(join(installed, pkg, 'package.json')).version, dependencies[pkg] ?? version(pkg), pkg)
  }
  compile(recipes, true)
  console.log('Isolated npm install and MCP stdio passed.')
  console.log(recipes.length + ' get_setup import statements compiled and validate_imports accepted all paths.')
  console.log('React Native', json(join(installed, 'react-native/package.json')).version)
  console.log(quickStarts.length + ' README quick starts and the custom passenger form compiled against the installed package.')
  for (const item of packed) console.log(item.filename, item.size + ' bytes', item.shasum)
  const count = (entries) => entries.flatMap(({ files }) => files).length
  console.log(simple.length + ' paths and ' + count(simple) + ' examples without animation peers, ' +
    recipes.length + ' paths and ' + count(recipes) + ' total standalone TSX files.')
  console.log(recipes.reduce((total, entry) => total + entry.exports.length + entry.typeExports.length, 0) +
    ' runtime and type exports checked against the installed package.')
} finally {
  rmSync(fixture, { recursive: true, force: true })
}
