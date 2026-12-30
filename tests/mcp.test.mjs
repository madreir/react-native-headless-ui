import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { spawn, spawnSync } from 'node:child_process'
import { once } from 'node:events'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createInterface } from 'node:readline'
import { fileURLToPath } from 'node:url'
import { Client } from '@modelcontextprotocol/client'
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio'
import { registry } from '../packages/mcp/src/catalog.mjs'
import app from '../example/app.json' with { type: 'json' }
import queries from './catalog-queries.json' with { type: 'json' }

const file = fileURLToPath(new URL('../packages/mcp/src/server.mjs', import.meta.url))
const client = new Client({ name: 'catalog-check', version: '1.0.0' })
const call = (name, args = {}) => client.callTool({ name, arguments: args })
const run = async (name, args) => {
  const result = await call(name, args)
  assert.ok(!result.isError, result.content[0]?.text)
  assert.deepEqual(result.structuredContent, JSON.parse(result.content[0].text))
  return result.structuredContent
}
before(() => client.connect(new StdioClientTransport({ command: process.execPath, args: [file] })))
after(() => client.close())

const example = fileURLToPath(new URL('../examples/recipe.mjs', import.meta.url))
function recipe(...args) {
  return spawnSync(process.execPath, [example, ...args], { encoding: 'utf8', cwd: tmpdir(), timeout: 20000 })
}

test('the terminal client finds a core hook and writes just the matching TSX to stdout', () => {
  const found = recipe('--search', 'поиск по списку', '--core-only')
  assert.equal(found.status, 0, found.stderr)
  assert.match(found.stdout, /^Combobox \/ useCombobox/)
  const snippet = recipe('useCombobox')
  assert.equal(snippet.status, 0, snippet.stderr)
  assert.equal(snippet.stdout, registry.items.find((item) => item.id === 'combobox').hookExample + '\n')
})

test('the terminal client creates a requested file and never replaces an existing customization', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'headless-recipe-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const path = join(dir, 'My sheet.tsx')
  const unknown = recipe('MissingControl', '--out', path)
  assert.equal(unknown.status, 1)
  assert.match(unknown.stderr, /Unknown component/)
  assert.equal(existsSync(path), false)
  const first = recipe('bottom-sheet', '--out', path)
  assert.equal(first.status, 0, first.stderr)
  assert.match(first.stdout, /react-native-gesture-handler/)
  assert.equal(readFileSync(path, 'utf8'), registry.items.find((item) => item.id === 'bottom-sheet').example + '\n')
  writeFileSync(path, 'local changes')
  const second = recipe('useSwitch', '--out', path)
  assert.equal(second.status, 1)
  assert.match(second.stderr, /already exists/)
  assert.equal(readFileSync(path, 'utf8'), 'local changes')
})

test('server exposes a read-only local catalog through five tools', async () => {
  const { tools } = await client.listTools()
  assert.deepEqual(tools.map((tool) => tool.name).sort(), [
    'get_component', 'get_setup', 'list_components', 'search_components', 'validate_imports',
  ])
  assert.ok(tools.every(({ annotations }) => annotations.readOnlyHint && !annotations.openWorldHint))
})

test('list covers every public export and does not count hook and adapter entries as component families', async () => {
  const { total, items } = await run('list_components')
  assert.equal(total, registry.items.length)
  assert.ok(items.filter((item) => item.kind === 'component').length > 50)
  const core = await run('list_components', { coreOnly: true })
  assert.ok(core.items.every((item) => !item.peers.length))
  assert.ok(core.items.some((item) => item.id === 'calendar'))
  assert.ok(!core.items.some((item) => item.id === 'range-slider'))
})

test('search understands exact names, Russian intent, categories and limits', async () => {
  for (const [query, id] of [['Range Slider', 'range-slider'], ['одноразовый код', 'otp-input'], ['tree', 'tree'], ['price', 'range-slider']]) {
    const result = await run('search_components', { query, limit: 1 })
    assert.deepEqual(result.items.map((item) => item.id), [id])
  }
  assert.equal((await run('search_components', { group: 'Dates', query: 'toast' })).total, 0)
})

test('English and Russian task queries find the intended entry first over stdio', async () => {
  for (const [query, expected] of queries) {
    const result = await run('search_components', { query, limit: 1 })
    assert.equal(result.items[0]?.id, expected, query)
  }
  for (const query of ['not-a-real-component', '🪐', 'случайная фраза', '---', 'метеорит список', 'date spaceship', 'nonexistent chart library']) {
    assert.equal((await run('search_components', { query })).total, 0)
  }
})

test('entry lookup accepts a part name, a subpath and a full import', async () => {
  for (const name of ['DialogClose', 'dialog', '@madreir/react-native-headless-ui/dialog']) {
    const entry = await run('get_component', { name })
    assert.ok(entry.exports.includes('DialogContent'))
    assert.match(entry.types, /interface DialogProps/)
    assert.match(entry.example, /from '@madreir\/react-native-headless-ui\/dialog'/)
  }
  assert.ok((await run('get_component', { name: 'BottomSheet' })).relatedTypes['internal/sheet'])
})

test('asking by hook name returns a standalone native host example for that hook', async () => {
  for (const { id, hook } of registry.items.filter((item) => item.hook)) {
    const component = await run('get_component', { name: id })
    const alternative = await run('get_component', { name: hook })
    assert.equal(component.hook, hook)
    assert.equal(component.path, alternative.path)
    assert.equal(component.exampleUrl, app.expo.scheme + '://code/' + id)
    assert.equal(alternative.exampleUrl, app.expo.scheme + '://hook/' + id)
    assert.equal(alternative.demoUrl, component.demoUrl)
    assert.notEqual(component.example, alternative.example)
    assert.match(alternative.example, new RegExp('\\b' + hook + '(?:<[^>]+>)?\\('))
    assert.match(alternative.example, /from 'react-native'/)
    const brief = await run('get_component', { name: hook, includeExample: false })
    assert.equal(brief.example, undefined)
    assert.equal(brief.exampleUrl, undefined)
  }
})

test('all resources can be read and their standalone recipes match the catalog', async () => {
  const { resources } = await client.listResources()
  assert.equal(resources.length, registry.items.length + 1)
  for (const { uri } of resources) {
    const { contents } = await client.readResource({ uri })
    const record = JSON.parse(contents[0].text)
    if (uri === 'headless-ui://catalog/') assert.equal(record.total, registry.items.length)
    else {
      assert.equal(record.example, registry.items.find((item) => item.id === record.id).example)
      assert.equal(record.demoUrl, app.expo.scheme + '://component/' + record.id)
    }
  }
})

test('all public paths and named declarations can be requested together or in parallel', async () => {
  const setup = await run('get_setup', { names: registry.items.map((entry) => entry.id) })
  assert.equal(setup.imports.length, registry.items.length)
  const imports = registry.items.map((item) => ({ path: item.path, symbols: item.exports, types: item.typeExports }))
  assert.equal((await run('validate_imports', { imports })).valid, true)
  await Promise.all(registry.items.map(async (entry) => {
    assert.ok(setup.imports.includes("import { " + entry.name + " } from '" + entry.path + "'"))
    const names = [...entry.exports, ...entry.typeExports].filter((symbol) => symbol !== 'default')
    const parts = await run('get_setup', { names })
    const expected = names.map((name) => entry.typeExports.includes(name) ? 'type ' + name : name)
    assert.deepEqual(parts.imports, ["import { " + expected.join(', ') + " } from '" + entry.path + "'"])
    const demo = await run('get_component', { name: entry.path, includeExample: false, includeTypes: false })
    assert.equal(demo.demoUrl, app.expo.scheme + '://component/' + entry.id)
  }))
})

test('every named export is the first search result and resolves to its owner over stdio', async () => {
  const cases = registry.items.flatMap((entry) => [...entry.exports, ...entry.typeExports]
    .filter((name) => name !== 'default').map((name) => ({ name, id: entry.id })))
  for (let offset = 0; offset < cases.length; offset += 16) {
    await Promise.all(cases.slice(offset, offset + 16).map(async ({ name, id }) => {
      const result = await run('search_components', { query: name, limit: 1 })
      assert.equal(result.items[0]?.id, id, name)
      const detail = await run('get_component', { name, includeTypes: false, includeExample: false })
      assert.equal(detail.id, id, name)
    }))
  }
})

test('setup resolves optional dependencies once across several features', async () => {
  const simple = await run('get_setup', { names: ['checkbox', 'tags-input'] })
  assert.deepEqual(Object.keys(simple.peers), ['react', 'react-native'])
  assert.equal(simple.steps[0], 'npm install @madreir/react-native-headless-ui')
  assert.doesNotMatch(simple.steps.join(' '), /\.tgz|npm (ci|pack)\b/)
  const gesture = await run('get_setup', { names: ['slider', 'Slider', 'reorderable-list'] })
  assert.equal(gesture.imports.length, 2)
  assert.equal(Object.keys(gesture.peers).length, 5)
  assert.ok(gesture.steps.some((step) => step.includes('GestureHandlerRootView')))
})

test('runtime import validation catches invented subpaths and suggests the correct owner', async () => {
  const { valid, results } = await run('validate_imports', { imports: [
    { path: '@madreir/react-native-headless-ui/tabs', symbols: ['Tabs', 'TabPanel'] },
    { path: '@madreir/react-native-headless-ui', symbols: ['Calendar'] },
    { path: '@madreir/react-native-headless-ui/accordion', symbols: ['TabPanel', 'Missing'] },
    { path: 'react-native-headless-ui/tabs', symbols: ['Tabs'] },
  ] })
  assert.equal(valid, false)
  assert.equal(results[0].valid, true)
  assert.deepEqual(results[1].suggestions, ['@madreir/react-native-headless-ui/calendar'])
  assert.deepEqual(results[2].unknown, ['TabPanel', 'Missing'])
  assert.equal(results[3].valid, false)
  assert.deepEqual(results[3].suggestions, ['@madreir/react-native-headless-ui/tabs'])
})

test('invalid requests are rejected and a fresh request still works', async () => {
  for (const name of ['../package.json', '__proto__', 'file:///etc/hosts']) {
    const result = await call('get_component', { name })
    assert.equal(result.isError, true)
    assert.match(result.content[0].text, /Unknown component/)
  }
  const bad = await call('search_components', { query: 'a', limit: -3 })
  assert.equal(bad.isError, true)
  assert.equal((await run('get_component', { name: 'tabs', includeTypes: false })).types, undefined)
})

// Exercise the documented OTP workflow as a client that reads only text.
// The SDK used by the rest of the suite can negotiate a newer protocol.
for (const protocolVersion of ['2024-11-05', '2025-03-26', '2025-06-18', '2025-11-25']) {
  test('stdio text replies and resource lookup for MCP ' + protocolVersion, { timeout: 10000 }, async (t) => {
    const child = spawn(process.execPath, [file], { stdio: ['pipe', 'pipe', 'inherit'], signal: t.signal })
    const closed = once(child, 'close')
    const stream = createInterface({ input: child.stdout })[Symbol.asyncIterator]()
    const send = (payload) => child.stdin.write(JSON.stringify({ jsonrpc: '2.0', ...payload }) + '\n')
    let id = 0
    async function request(method, params = {}) {
      send({ id: ++id, method, params })
      const reply = JSON.parse((await stream.next()).value)
      assert.equal(reply.jsonrpc, '2.0')
      assert.equal(reply.id, id)
      assert.equal(reply.error, undefined)
      return reply.result
    }
    async function tool(name, args = {}) {
      const reply = await request('tools/call', { name, arguments: args })
      assert.ok(!reply.isError, reply.content[0]?.text)
      return JSON.parse(reply.content[0].text)
    }

    try {
      const init = await request('initialize', {
        protocolVersion, capabilities: {}, clientInfo: { name: 'legacy-test', version: '1' },
      })
      assert.equal(init.protocolVersion, protocolVersion)
      send({ method: 'notifications/initialized' })
      assert.equal((await request('tools/list')).tools.length, 5)
      assert.equal((await tool('list_components')).items.length, registry.items.length)
      const search = await tool('search_components', { query: 'одноразовый код', coreOnly: true, limit: 1 })
      const { name, path } = search.items[0]
      assert.equal(name, 'OtpInput')
      const details = await tool('get_component', { name })
      const setup = await tool('get_setup', { names: [name, 'OtpSlotState'] })
      assert.deepEqual(setup.imports, [`import { OtpInput, type OtpSlotState } from '${path}'`])
      const imports = [{ path, symbols: [name], types: ['OtpSlotState'] }]
      assert.equal((await tool('validate_imports', { imports })).valid, true)
      const invalid = [{ path, symbols: ['OtpSlotState'] }]
      assert.equal((await tool('validate_imports', { imports: invalid })).valid, false)
      const { resources } = await request('resources/list')
      const { uri } = resources.find((resource) => resource.name === name)
      const { contents } = await request('resources/read', { uri })
      assert.deepEqual(JSON.parse(contents[0].text), details)
      assert.deepEqual(await request('ping'), {})
    } finally {
      child.stdin.end()
      assert.equal((await closed)[0], 0)
    }
  })
}

test('setup preserves requested component parts and named types without duplicate imports', async () => {
  const request = await run('get_setup', { names: ['dialog', 'DialogClose', 'DialogProps', 'Dialog'] })
  assert.deepEqual(request.imports, ["import { Dialog, DialogClose, type DialogProps } from '@madreir/react-native-headless-ui/dialog'"])
  const match = await run('search_components', { query: '@madreir/react-native-headless-ui/reanimated/motion' })
  assert.equal(match.items[0].id, 'reanimated/motion')
})

test('the registry distinguishes declarations from runtime exports and follows transitive references', async () => {
  const menu = await run('get_component', { name: 'MenuProps' })
  assert.ok(menu.typeExports.includes('MenuProps'))
  assert.match(menu.relatedTypes.popover, /interface PopoverProps/)
  assert.match(menu.relatedTypes['internal/placement'], /type Placement/)
  const check = await run('validate_imports', { imports: [
    { path: menu.path, types: ['MenuProps'], symbols: ['Menu'] },
    { path: menu.path, symbols: ['MenuProps'] },
    { path: menu.path, types: ['DialogProps'] },
  ] })
  assert.equal(check.valid, false)
  assert.equal(check.results[0].valid, true)
  assert.deepEqual(check.results[1].unknown, ['MenuProps'])
  assert.deepEqual(check.results[2].unknownTypes, ['DialogProps'])
  assert.deepEqual(check.results[2].suggestions, ['@madreir/react-native-headless-ui/dialog'])
  assert.equal((await call('validate_imports', { imports: [{ path: menu.path }] })).isError, true)
})

test('component metadata exposes composed part names and opt-in motion imports', async () => {
  const date = await run('get_component', { name: 'DateRangePicker', includeTypes: false })
  assert.ok(date.parts.includes('Calendar.day'))
  assert.ok(date.parts.includes('Calendar.dayLabel'))
  const setup = await run('get_setup', { names: ['Parts', 'AnimatedParts', 'ReanimatedDrawer'] })
  assert.equal(setup.imports.length, 3)
  assert.ok(setup.peers['react-native-gesture-handler'])
})
