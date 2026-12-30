import assert from 'node:assert/strict'
import { open, snapshot, tap } from './android-device.mjs'

// Inspect the native nodes after each gesture. Visible text alone won't
// detect stale accessibility descriptions after a mixed or busy state.
function check(id, description, verify) {
  const started = Date.now()
  open(id)
  verify()
  console.log('PASS ' + id + ' ' + description + ' (' + ((Date.now() - started) / 1000).toFixed(2) + ' seconds)')
}

function expectState(view, name, props) {
  const { attributes } = view(name)
  for (const [key, expected] of Object.entries(props)) {
    assert.equal(attributes[key], String(expected), name + ' · ' + key)
  }
}

check('checkbox', 'group label, mixed, checked and unchecked children', () => {
  const group = 'select-all'
  const initial = snapshot(group)
  const mixed = initial(group).attributes['content-desc']
  // Android localizes the state suffix, the accessible name belongs to the app.
  assert.match(mixed, /^Pack everything, .+/)
  expectState(initial, group, { class: 'android.widget.CheckBox' })
  expectState(initial, 'Passport', { checked: true, checkable: true })
  expectState(initial, 'Charger', { checked: false, checkable: true })
  tap(group, initial)
  const all = snapshot(group)
  expectState(all, 'Charger', { checked: true })
  expectState(all, group, { checked: true, 'content-desc': 'Pack everything' })
  tap('Passport', all)
  const partial = snapshot(group)
  expectState(partial, group, { 'content-desc': mixed })
  expectState(partial, 'Passport', { checked: false })
  tap(group, partial)
  tap(group)
  const empty = snapshot(group)
  expectState(empty, group, { checked: false, checkable: true, 'content-desc': 'Pack everything' })
  expectState(empty, 'Charger', { checked: false })
})

check('async-button', 'button description after an error, reset and successful retry', () => {
  const initial = snapshot('download')
  expectState(initial, 'download', { 'content-desc': 'Download guide', enabled: true })
  tap('offline', initial)
  tap('download')
  const failed = snapshot('Offline · Retry')
  expectState(failed, 'download', { enabled: true, 'content-desc': 'Offline · Retry' })
  tap('offline', failed)
  const reset = snapshot('Download guide')
  expectState(reset, 'download', { enabled: true, 'content-desc': 'Download guide' })
  tap('download', reset)
  const saved = snapshot('Saved offline')
  expectState(saved, 'download', { enabled: true, 'content-desc': 'Saved offline' })
})

check('switch', 'independent switch values', () => {
  const before = snapshot('train-switch')
  expectState(before, 'train-switch', { class: 'android.widget.Switch', checkable: true, checked: true })
  expectState(before, 'Weather alerts', { checked: false })
  tap('train-switch', before)
  const off = snapshot('train-switch')
  expectState(off, 'train-switch', { checked: false })
  tap('Weather alerts', off)
  const after = snapshot('train-switch')
  expectState(after, 'Weather alerts', { checked: true })
  expectState(after, 'train-switch', { checked: false })
})

check('radio-group', 'single choice and disabled option', () => {
  const regular = 'Standard, $24'
  const reserved = 'Reserved, $36'
  const sold = 'First class, Sold out'
  const before = snapshot(reserved)
  expectState(before, regular, { class: 'android.widget.RadioButton', checkable: true, checked: false })
  expectState(before, reserved, { checked: true })
  expectState(before, sold, { checked: false, enabled: false })
  tap(regular, before)
  const after = snapshot(regular)
  expectState(after, reserved, { checked: false })
  expectState(after, regular, { checked: true })
  expectState(after, sold, { checked: false, enabled: false })
})

check('toggle-group', 'selection limit and recovery', () => {
  const start = snapshot('Food')
  expectState(start, 'Food', { class: 'android.widget.ToggleButton', checked: false })
  expectState(start, 'Nature', { checked: true })
  expectState(start, 'Design', { enabled: true })
  tap('Food', start)
  const full = snapshot('Food')
  expectState(full, 'Food', { checked: true, enabled: true })
  expectState(full, 'Design', { enabled: false })
  tap('Food', full)
  const after = snapshot('Food')
  expectState(after, 'Food', { checked: false })
  expectState(after, 'Design', { enabled: true })
})

check('tabs', 'selected tab and panel', () => {
  const before = snapshot('Morning')
  expectState(before, 'Morning', { selected: true })
  expectState(before, 'Noon', { selected: false })
  tap('Noon', before)
  const after = snapshot('Visit the open-air museum')
  expectState(after, 'Morning', { selected: false })
  expectState(after, 'Noon', { selected: true })
})

check('accordion', 'answer follows the active question', () => {
  const before = snapshot('Rooms are ready from 3 PM. You can leave your bags at the front desk earlier.')
  expectState(before, 'question-0', { enabled: true })
  tap('question-1', before)
  const after = snapshot('Choose a new arrival date in the trip planner.')
  expectState(after, 'question-1', { enabled: true })
})
