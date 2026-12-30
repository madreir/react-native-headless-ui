import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { stateFlow, verifyCaptures } from './mobile/captures.mjs'

const catalog = [{ id: 'checkbox' }, { id: 'reanimated/motion' }]
const capture = (prefix = '') => [
  [prefix + 'checkbox.png', 100n],
  [prefix + 'reanimated-motion.png', 200n],
]

test('a fresh screenshot is required for every catalog entry, including nested paths', () => {
  const updated = new Map(capture())
  verifyCaptures(catalog, 1, new Map(), updated)
  const stale = new Map([['checkbox.png', 100n]])
  assert.throws(() => verifyCaptures(catalog, 1, stale, updated), assert.AssertionError)
  stale.set('checkbox.png', 80n)
  verifyCaptures(catalog, 1, stale, updated)
})

test('each device contributes a complete set even when a previous run shares the directory', () => {
  const before = new Map(capture('device-12-'))
  const after = new Map([...before, ...capture('device-21-'), ...capture('device-34-')])
  verifyCaptures(catalog, 2, before, after)
  after.delete('device-34-checkbox.png')
  assert.throws(() => verifyCaptures(catalog, 2, before, after), assert.AssertionError)
})

test('a missing Maestro shard variable or a naming collision fails the capture check', () => {
  const colliding = new Map(capture('device-42-'))
  const missingId = new Map(capture('device-undefined-'))
  assert.throws(() => verifyCaptures(catalog, 2, new Map(), colliding), /one new set/)
  assert.throws(() => verifyCaptures(catalog, 2, new Map(), missingId), /Missing screenshot group/)
})

test('capture markers preserve every action and generate one identifier per parallel flow', () => {
  const dir = new URL('./mobile/flows/', import.meta.url)
  let count = 0
  for (const file of readdirSync(dir).filter((name) => name.endsWith('.yaml'))) {
    const source = readFileSync(new URL(file, dir), 'utf8')
    const plan = stateFlow(file.slice(0, -5), source, 2)
    if (!plan) continue
    const actions = plan.yaml.replace(/^- evalScript: .*\n/m, '')
      .replace(/^- waitForAnimationToEnd:\n    timeout: 2000\n- takeScreenshot: .*\n/gm, '')
    assert.equal(actions, source.replace(/^# capture .*\n/gm, ''))
    assert.equal(plan.yaml.match(/^- evalScript: /gm).length, 1)
    for (const { id } of plan.entries) {
      assert.ok(plan.yaml.includes('takeScreenshot: ' + plan.namespace + 'device-${output.captureId}-' + id + '\n'))
      count++
    }
  }
  assert.ok(count >= 34)
})

test('a new catalog capture cannot mask a missing interaction or a stale frame from another flow', () => {
  const source = 'appId: demo\n---\n- tapOn: More\n# capture checkbox\n'
  const plan = stateFlow('toggle', source, 1)
  assert.ok(!plan.yaml.includes('evalScript'))
  const file = 'state_toggle_checkbox.png'
  assert.ok(plan.yaml.includes('takeScreenshot: state_toggle_checkbox\n'))
  const before = new Map([[file, 42n]])
  const after = new Map([[file, 42n], ['state_other_checkbox.png', 10n], ...capture()])
  verifyCaptures(catalog, 1, before, after)
  assert.throws(() => verifyCaptures(plan.entries, 1, before, after, plan.namespace), /one new set/)
  after.set(file, 43n)
  verifyCaptures(plan.entries, 1, before, after, plan.namespace)
})

test('capture markers must be unique within the flow and safe as filenames', () => {
  assert.equal(stateFlow('demo', '---\n- tapOn: More', 2), null)
  assert.throws(() => stateFlow('demo', '---\n# capture one\n# capture one\n', 1), /Duplicate capture/)
  assert.throws(() => stateFlow('demo', '---\n# capture ../foo\n', 1), assert.AssertionError)
})
