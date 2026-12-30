import { test } from 'node:test'
import assert from 'node:assert/strict'
import { placePopover } from '../dist/internal/placement.js'

const viewport = { x: 10, y: 30, width: 360, height: 600 }
const button = { x: 80, y: 60, width: 50, height: 40 }
const panel = { width: 100, height: 110 }
const floating = (anchor = button, size = panel, side = 'bottom', align = 'start', rtl = false) =>
  placePopover(anchor, viewport, size, side, align, 8, 12, { bottom: 20 }, rtl)

test('popover subtracts modal origin, flips at top and respects right-to-left alignment', () => {
  const pos = floating(button, panel, 'top')
  assert.equal(pos.placement, 'bottom')
  assert.deepEqual([pos.left, pos.top], [70, 78])
  assert.equal(floating(button, panel, 'bottom', 'start', true).left, 20)
  assert.equal(floating(button, panel, 'bottom', 'end').left, 20)
})

test('popover clips oversized panels to the largest available region', () => {
  const pos = floating({ ...button, y: 520, x: 355 }, { width: 650, height: 950 })
  assert.equal(pos.placement, 'top')
  assert.equal(pos.left, 12)
  assert.equal(pos.top, 12)
  assert.equal(pos.maxWidth, 336)
  assert.equal(pos.maxHeight, 470)
})

test('randomized corner placements stay inside the safe region', () => {
  for (let x = -20; x < 420; x += 17) {
    for (let y = -50; y < 720; y += 11) {
      const { left, top, maxWidth, maxHeight } = floating({ ...button, x, y })
      assert.ok(left >= 12 && left + Math.min(maxWidth, panel.width) <= 348)
      assert.ok(top >= 12 && top + Math.min(maxHeight, panel.height) <= 568)
    }
  }
})
