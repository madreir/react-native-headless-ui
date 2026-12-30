import { spawnSync } from 'node:child_process'
import assert from 'node:assert/strict'
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { capturePlan, captureTimes, screenshotName, stateFlow, verifyCaptures } from './captures.mjs'

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    device: { type: 'string', default: process.env.MAESTRO_DEVICE_ID },
    output: { type: 'string' },
    screenshots: { type: 'boolean' },
  },
})
if (!values.device) throw new Error('Pass --device <simulator UDID or emulator serial>. The demo must be installed.')
const targets = [...new Set(values.device.split(',').map((id) => id.trim()))]
if (targets.some((id) => !id)) throw new Error('Expected a non-empty ID for each device')
const here = fileURLToPath(new URL('.', import.meta.url))
const flows = readdirSync(join(here, 'flows')).filter((file) => file.endsWith('.yaml')).sort()
const catalog = JSON.parse(readFileSync(join(here, '../../examples/catalog.json'), 'utf8'))
const captures = new Map()
const temp = mkdtempSync(join(tmpdir(), 'rn-headless-maestro-'))
const output = values.output ? resolve(values.output) : mkdtempSync(join(tmpdir(), 'rn-headless-results-'))
mkdirSync(output, { recursive: true })
console.log('Maestro results', output)

function start(title) {
  // Let open.yaml handle the initial system URL permission prompt on iOS.
  return ['appId: dev.headlessui.demo', 'name: ' + title, '---',
    '- runFlow: ' + JSON.stringify(join(here, 'start.yaml')),
    '- runFlow:', '    file: ' + JSON.stringify(join(here, 'open.yaml')), '    env:', '      ID: ' + catalog[0].id]
}

function finish(name, commands) {
  commands.push('- tapOn:', '    id: back', '- assertVisible:', '    id: catalog-search')
  const file = join(temp, name + '.yaml')
  writeFileSync(file, commands.join('\n') + '\n')
  return file
}

function smoke() {
  const commands = start('All public entry points')
  const { start: setup, prefix } = capturePlan(targets.length)
  if (values.screenshots) {
    captures.set('', catalog)
    commands.push(...setup)
  }
  for (const { id } of catalog) {
    if (id !== catalog[0].id) {
      commands.push('- openLink: headless-ui-demo://component/' + id, '- assertVisible:', '    id: title-' + id)
    }
    if (values.screenshots) commands.push('- takeScreenshot: ' + prefix + screenshotName(id))
  }
  return finish('catalog', commands)
}

function states(name) {
  const selected = name === undefined ? flows : flows.filter((file) => file === name + '.yaml')
  if (!selected.length) throw new Error('Unknown interaction flow: ' + name)
  const dir = join(temp, 'states')
  mkdirSync(dir, { recursive: true })
  for (const helper of ['open.yaml', 'start.yaml']) copyFileSync(join(here, helper), join(temp, helper))
  const files = []
  for (const flow of selected) {
    const source = readFileSync(join(here, 'flows', flow), 'utf8')
    const result = stateFlow(flow.slice(0, -5), source, targets.length)
    if (!result) continue
    captures.set(result.namespace, result.entries)
    const file = join(dir, 'states-' + flow)
    writeFileSync(file, result.yaml)
    files.push(file)
  }
  assert.ok(files.length, 'No state captures found' + (name ? ' in ' + name : ''))
  return files
}

async function examples() {
  const { Client } = await import('@modelcontextprotocol/client')
  const { StdioClientTransport } = await import('@modelcontextprotocol/client/stdio')
  const client = new Client({ name: 'mobile-examples', version: '1.0.0' })
  const commands = start('Open all MCP examples in the native demo')
  try {
    await client.connect(new StdioClientTransport({
      command: process.execPath, args: [join(here, '../../packages/mcp/src/server.mjs')],
    }))
    for (const { id, hook } of catalog) {
      for (const name of hook ? [id, hook] : [id]) {
        const reply = await client.callTool({ name: 'get_component', arguments: { name, includeTypes: false } })
        assert.ok(!reply.isError, name)
        const { exampleUrl } = reply.structuredContent
        const isHook = name === hook
        assert.equal(exampleUrl, 'headless-ui-demo://' + (isHook ? 'hook/' : 'code/') + id)
        commands.push('- openLink: ' + exampleUrl, '- assertVisible:', '    id: title-' + id,
          '- assertVisible: ' + (isHook ? hook : 'Starter') + ' · TSX',
          '- assertVisible: ' + (isHook ? 'Copy hook code' : 'Copy starter code'))
      }
    }
  } finally {
    await client.close()
  }
  return finish('examples', commands)
}

try {
  const suites = positionals.length ? positionals : ['catalog', 'examples', 'flows']
  const exampleFlow = suites.includes('examples') ? await examples() : undefined
  const files = new Set(suites.flatMap((name) => {
    if (name === 'catalog') return smoke()
    if (name === 'states') return states()
    if (name.startsWith('states/')) return states(name.slice('states/'.length))
    if (name === 'examples') return exampleFlow
    if (name === 'flows') return flows.map((file) => join(here, 'flows', file))
    if (!flows.includes(name + '.yaml')) throw new Error('Expected catalog, examples, states, flows or a flow name')
    return join(here, 'flows', name + '.yaml')
  }))
  const before = captures.size ? captureTimes(output) : null
  const result = spawnSync('maestro', [
    '--device', targets.join(','), 'test', '--no-ansi', '--format', 'JUNIT', '--output', join(output, 'junit.xml'),
    ...(targets.length > 1 ? ['--shard-all', String(targets.length)] : []),
    '--debug-output', output, '--test-output-dir', output, ...files,
  ], {
    stdio: 'inherit',
    env: {
      MAESTRO_DRIVER_STARTUP_TIMEOUT: '120000', ...process.env,
      MAESTRO_CLI_NO_ANALYTICS: '1', MAESTRO_CLI_ANALYSIS_NOTIFICATION_DISABLED: 'true',
    },
  })
  if (result.error) throw result.error
  if (before && result.status === 0) {
    const after = captureTimes(output)
    let total = 0
    for (const [namespace, entries] of captures) {
      verifyCaptures(entries, targets.length, before, after, namespace)
      total += entries.length * targets.length
    }
    console.log(`Verified ${total} fresh screenshots across ${targets.length} device(s).`)
  }
  process.exitCode = result.status ?? 1
} finally {
  rmSync(temp, { recursive: true, force: true })
}
