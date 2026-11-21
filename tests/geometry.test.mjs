import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mod, nearestPoint, quantize } from '../dist/internal/geometry.js'
import { digitSlots, formatIntermediate, numberParts, prepareNumberFormat } from '../dist/internal/number-format.js'
import { positionIndex, resolveStops } from '../dist/internal/sheet-positions.js'

test('snap points are sorted and deduplicated after resolving percentages', () => {
  assert.deepEqual(resolveStops(['75%', 100, '50%', 0, 700], 400, 200), [100, 200, 300, 400])
  assert.equal(nearestPoint([20, 200, 400], 175), 200)
  assert.equal(positionIndex([100, 200, 300], 400, 100), 2)
  assert.equal(positionIndex([100, 200, 300], 400, 400), -1)
})

test('quantized values reach the endpoint and loop indices wrap in both directions', () => {
  assert.equal(quantize(10, 0, 10, 3), 10)
  assert.equal(quantize(0.3, 0, 1, 0.1), 0.3)
  assert.equal(mod(-1, 4), 3)
  assert.equal(mod(4, 4), 0)
})

test('counting animation preserves currency, percentage and grouping symbols', () => {
  const inputs = [
    ['ru-RU', { style: 'currency', currency: 'RUB' }, -1234.5],
    ['ar-EG', { style: 'currency', currency: 'EGP' }, 9876.25],
    ['en-IN', { minimumFractionDigits: 2 }, 12345678.9],
    ['en-US', { style: 'percent', minimumFractionDigits: 1 }, 0.157],
  ]
  for (const [locale, options, value] of inputs) {
    const formatter = new Intl.NumberFormat(locale, options)
    assert.equal(formatIntermediate(value, prepareNumberFormat(formatter)), formatter.format(value))

    const nativeParts = formatter.formatToParts(value)
    Object.defineProperty(formatter, 'formatToParts', { value: undefined })
    const format = prepareNumberFormat(formatter)
    const fallbackParts = numberParts(formatter, value, format.numerals, format.decimal)
    assert.equal(formatIntermediate(value, format), formatter.format(value))
    assert.equal(fallbackParts.map((part) => part.value).join(''), formatter.format(value))
    const roll = (parts) => digitSlots(parts, format.numerals).filter((slot) => slot.digit >= 0)
    assert.deepEqual(roll(fallbackParts), roll(nativeParts))
  }
})
