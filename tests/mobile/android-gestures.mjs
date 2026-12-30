import assert from 'node:assert/strict'
import { adb, open, point, snapshot, tap } from './android-device.mjs'

// These checks require the physical positions after native layout and a held drag,
// neither of which can be inferred from the labels on the demo screen.
const density = Number(adb('shell', 'wm', 'density').trim().match(/(\d+)$/)?.[1]) / 160
assert(density > 0, 'Unable to read display density')

function budget(low, high) {
  const box = snapshot('$' + low + ' – $' + high)
  const track = box('budget')
  for (const [label, value] of [['Minimum price', low], ['Maximum price', high]]) {
    const thumb = box(label)
    assert(thumb.right - thumb.left >= 44 * density - 1, label + ' has a narrow touch target')
    assert(thumb.bottom - thumb.top >= 44 * density - 1, label + ' has a short touch target')
    const actual = ((thumb.left + thumb.right) / 2 - track.left) / (track.right - track.left)
    assert(Math.abs(actual - value / 500) < 0.025, label + ' at ' + actual + ', expected ' + value / 500)
  }
  return track
}

open('range-slider')
const track = budget(100, 350)
adb('shell', 'input', 'swipe', ...point(track, 0.2), ...point(track, 0.85), 650)
budget(300, 350)
adb('shell', 'input', 'swipe', ...point(track, 0.7), ...point(track, 0.9), 650)
budget(300, 450)
console.log('RangeSlider positioned both thumbs before touch and respected the gap during drags.')

open('reorderable-list')
const stops = ['Tokyo', 'Kyoto', 'Hakone', 'Osaka']
function order(expected) {
  const box = snapshot('Tokyo')
  const rows = [...stops].sort((a, b) => box(a).top - box(b).top)
  assert.deepEqual(rows, expected)
  return box
}
function move(box, from, to) {
  adb('shell', 'input', 'touchscreen', 'draganddrop', ...point(box(from), 0.8), ...point(box(to), 0.8), 1450)
}
move(order(stops), 'Tokyo', 'Hakone')
move(order(['Kyoto', 'Hakone', 'Tokyo', 'Osaka']), 'Tokyo', 'Kyoto')
order(stops)
console.log('ReorderableList moved a stop down two positions and back to the top.')

const size = adb('shell', 'wm', 'size').trim().match(/(\d+)x(\d+)$/)
assert(size, 'Unable to read display dimensions')
const at = (x, y) => [Math.round(Number(size[1]) * x), Math.round(Number(size[2]) * y)]
for (const id of ['drawer', 'reanimated/drawer']) {
  open(id)
  for (const y of [0.22, 0.82, 0.12, 0.52, 0.30, 0.90]) {
    tap('trigger')
    snapshot('Close drawer')
    if (y === 0.22) {
      adb('shell', 'input', 'swipe', ...at(0.65, y), ...at(0.64, 0.5), 500)
      snapshot('Close drawer')
    }
    adb('shell', 'input', 'swipe', ...at(0.65, y), ...at(0.08, y), y === 0.30 || y === 0.90 ? 230 : 450)
    snapshot('Guide · Kyoto')
    console.log('Drawer closed at height ' + y)
  }
  tap('trigger')
  tap('Osaka')
  snapshot('Guide · Osaka')
  console.log('Drawer ignored a vertical swipe and kept its destination buttons interactive.')
}
