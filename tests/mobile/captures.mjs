import assert from 'node:assert/strict'
import { existsSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

export function screenshotName(id) {
  return id.replaceAll('/', '-')
}

// Maestro 2.0.10 has no shard index. Generate a short anonymous identifier
// once inside each flow, so parallel devices can't overwrite each other.
export function capturePlan(devices) {
  return devices === 1 ? { start: [], prefix: '' } : {
    start: ['- evalScript: ${output.captureId = Math.random().toFixed(14).slice(2)}'],
    prefix: 'device-${output.captureId}-',
  }
}

// Capture points are comments in normal runs. This keeps the interactions
// and assertions identical when the gallery is regenerated.
export function stateFlow(name, source, devices) {
  const { start, prefix } = capturePlan(devices)
  const namespace = 'state_' + name + '_'
  const entries = []
  const yaml = source.replace(/^# capture (.+)$/gm, (_, id) => {
    assert.match(id, /^[a-z0-9-]+$/)
    assert.ok(!entries.some((entry) => entry.id === id), 'Duplicate capture: ' + id)
    entries.push({ id })
    return ['- waitForAnimationToEnd:', '    timeout: 2000', '- takeScreenshot: ' + namespace + prefix + id].join('\n')
  }).replace(/^---$/m, () => ['---', ...start].join('\n'))
  return entries.length ? { namespace, entries, yaml } : null
}

// A pre-existing screenshot must not hide a missing frame on a repeat run.
export function captureTimes(output) {
  const dir = join(output, 'screenshots')
  if (!existsSync(dir)) return new Map()
  return new Map(readdirSync(dir).filter((file) => file.endsWith('.png')).map((file) =>
    [file, statSync(join(dir, file), { bigint: true }).mtimeNs]))
}

export function verifyCaptures(catalog, devices, before, after, namespace = '') {
  const frames = new Map()
  for (const [path, time] of after) {
    if (before.get(path) === time) continue
    if (namespace ? !path.startsWith(namespace) : path.startsWith('state_')) continue
    const file = path.slice(namespace.length)
    const prefix = devices === 1 ? '' : file.match(/^device-\d+-/)?.[0]
    assert.ok(prefix !== undefined, 'Missing screenshot group for ' + file)
    if (!frames.has(prefix)) frames.set(prefix, [])
    frames.get(prefix).push(file.slice(prefix.length))
  }
  assert.equal(frames.size, devices, 'Expected one new set of screenshots per device')
  const expected = catalog.map(({ id }) => screenshotName(id) + '.png').sort()
  for (const captures of frames.values()) assert.deepEqual(captures.sort(), expected)
}
