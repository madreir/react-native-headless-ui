import { test } from 'node:test'
import assert from 'node:assert/strict'
import { quantize, numberBounds, stepValue } from '../dist/internal/geometry.js'
import { constrainThumb, nearestThumb, normalizeRange } from '../dist/internal/range.js'
import { dragOffset, moveItem, splitBounds, zoomLimit, zoomOffset } from '../dist/internal/drag.js'

test('incomplete step at the top still allows reaching the preceding stop', () => {
  assert.equal(stepValue(10, -1, 0, 10, 3), 9)
  assert.equal(stepValue(9, 1, 0, 10, 3), 10)
  assert.equal(stepValue(0.3, -1, 0, 1, 0.1), 0.2)
  assert.equal(stepValue(-0.2, 1, -0.5, 0.5, 0.1), -0.1)
  assert.equal(stepValue(0, -1, 0, 10, 0), 0)
})

test('the last short step is reachable by touch, including a step wider than the track', () => {
  assert.equal(quantize(9.49, 0, 10, 3), 9)
  assert.equal(quantize(9.51, 0, 10, 3), 10)
  assert.equal(quantize(6, 0, 10, 100), 10)
  assert.equal(quantize(-4, -10, 0, 100), 0)
})

test('large integer scales retain every stop during touch and accessibility actions', () => {
  const max = Number.MAX_SAFE_INTEGER
  const min = max - 100
  assert.equal(quantize(min + 7, min, max, 1), min + 7)
  assert.equal(stepValue(max, -1, min, max, 1), max - 1)
  assert.deepEqual(normalizeRange([max, max], min, max, 1, 2), [max - 2, max])
})

test('fractional steps advance in either direction and preserve a minimum gap on offset tracks', () => {
  for (const min of [-2, -1.7, -0.3, 0, 0.1, 1.3, 4.2, 100.16]) {
    for (const step of [0.001, 0.01, 0.03, 0.067, 0.1, 0.3, 0.5, 1, 3, 7, 10]) {
      for (const span of [0.03, 0.8, 1, 5, 10, 20]) {
        const max = min + span
        for (let i = 0; i <= 20; i++) {
          const stop = quantize(min + span * i / 20, min, max, step)
          if (stop < max - 1e-10) assert.ok(stepValue(stop, 1, min, max, step) > stop)
          if (stop > min + 1e-10) assert.ok(stepValue(stop, -1, min, max, step) < stop)
          for (const gap of [0, span / 4, span * 0.7, span]) {
            const [a, b] = normalizeRange([stop, stop], min, max, step, gap)
            assert.ok(a >= min && b <= max && b - a >= gap - 1e-10,
              JSON.stringify({ min, max, step, gap, stop, a, b }))
          }
        }
      }
    }
  }
})

test('invalid inputs never put NaN into a native transform', () => {
  assert.deepEqual(numberBounds(NaN, Infinity), { low: 0, high: 100 })
  assert.deepEqual(numberBounds(20, -5), { low: -5, high: 20 })
  assert.equal(quantize(34.15, 0, 100, NaN), 34.15)
  assert.equal(quantize(11, 0, 10, Infinity), 10)
  assert.deepEqual(splitBounds(100, NaN, 20), { min: 0, max: 0.8 })
})

test('overlapping thumbs can be separated by dragging in either direction', () => {
  assert.equal(nearestThumb(100, [100, 100], -8), 0)
  assert.equal(nearestThumb(0, [0, 0], 8), 1)
  assert.equal(nearestThumb(49, [50, 50], 6), 1)
  assert.equal(nearestThumb(51, [50, 50], -6), 0)
  assert.equal(nearestThumb(51, [10, 52], -6), 1)
})

test('normalization sorts reversed values and respects the minimum separation', () => {
  assert.deepEqual(normalizeRange([100, -100], -10, 10, 1, 5), [-10, 10])
  assert.deepEqual(normalizeRange([10, 10], 0, 10, 3, 5), [3, 10])
  assert.deepEqual(normalizeRange([NaN, Infinity], 0, 10, 1, 0), [0, 10])
  assert.deepEqual(normalizeRange([1, 1], 0, 1, 0.1, 0.3), [0.7, 1])
  assert.equal(nearestThumb(2, [3, 3]), 0)
  assert.equal(nearestThumb(4, [3, 3]), 1)
})

test('drag constraints never cross the other thumb or leave the valid range', () => {
  for (const step of [0, 0.1, 1, 2, 3, 12]) {
    for (const gap of [0, 0.3, 0.9, 1, 5, 10]) {
      for (let i = -10; i <= 30; i++) {
        const [a, b] = normalizeRange([i / 2, i / 2 + 1], -3, 7, step, gap)
        assert.ok(a >= -3 && b <= 7 && b - a >= gap - 1e-10)
        const lower = constrainThumb(0, 7, b, -3, 7, step, gap)
        const upper = constrainThumb(1, -3, a, -3, 7, step, gap)
        assert.ok(lower >= -3 && b - lower >= gap - 1e-10)
        assert.ok(upper <= 7 && upper - a >= gap - 1e-10)
      }
    }
  }
})

test('split panes degrade proportionally if the viewport is too small', () => {
  assert.deepEqual(splitBounds(100, 25, 30), { min: 0.25, max: 0.7 })
  assert.deepEqual(splitBounds(80, 60, 60), { min: 0.5, max: 0.5 })
  assert.deepEqual(splitBounds(0, 10, 15), { min: 0, max: 1 })
})

test('reordering is immutable in either direction and ignores invalid moves', () => {
  const values = Object.freeze(['A', 'B', 'C'])
  assert.deepEqual(moveItem(values, 0, 2), ['B', 'C', 'A'])
  assert.deepEqual(moveItem(values, 2, 0), ['C', 'A', 'B'])
  for (const to of [0, -1, 0.5, 3, NaN]) assert.equal(moveItem(values, 0, to), values)
})

test('only rows between source and destination shift in a drag', () => {
  const offsets = (a, b) => [0, 1, 2, 3].map((i) => dragOffset(i, a, b, 48))
  assert.deepEqual(offsets(0, 2), [0, -48, -48, 0])
  assert.deepEqual(offsets(2, 0), [48, 48, 0, 0])
  assert.deepEqual(offsets(-1, -1), [0, 0, 0, 0])
})

test('pinching about an off-center focal point preserves that point in the viewport', () => {
  assert.equal(zoomOffset(75, 75, 200, 0, 1, 2), 25)
  assert.equal(zoomOffset(95, 75, 200, 25, 2, 3), 70)
  assert.equal(zoomOffset(100, 100, 200, 50, 2, 1), 0)
  assert.equal(zoomLimit(-150, 200, 2), -100)
})
