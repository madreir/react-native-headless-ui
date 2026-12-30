import { test } from 'node:test'
import assert from 'node:assert/strict'
import { checkRange, coerceMonth, dayDate, dayOffset, isDay, localDay, monthGrid, shiftMonth } from '../dist/internal/calendar.js'
import { closestEnabled, enabledIndex, timeParts } from '../dist/internal/wheel.js'

test('day validation catches rollover dates, padding errors and non-leap centuries', () => {
  for (const text of ['', '2024-2-29', '1900-02-29', '2022-10-32', '0000-01-01', null]) assert.equal(isDay(text), false)
  for (const text of ['2000-02-29', '2024-02-29', '0001-01-01', '9999-12-31']) assert.equal(isDay(text), true)
})

test('grid has full weeks for leap day, a short February and December rollover', () => {
  assert.equal(monthGrid('2021-02').length, 28)
  assert.equal(monthGrid('2021-02', 1, true).length, 42)
  assert.ok(monthGrid('2024-02').includes('2024-02-29'))
  assert.equal(monthGrid('2023-12', 0).at(-1), '2024-01-06')
})

test('local day and pure calendar offsets are stable across DST boundaries', () => {
  assert.equal(localDay(new Date(2026, 2, 8, 0, 1)), '2026-03-08')
  assert.equal(dayOffset('2026-03-08', 1), '2026-03-09')
  assert.equal(dayOffset('2026-11-01', -1), '2026-10-31')
})

test('month bounds prevent navigation past limits and retain all years', () => {
  assert.equal(coerceMonth('2025-03', '2025-08-03'), '2025-08')
  assert.equal(coerceMonth('2025-12', undefined, '2025-08-03'), '2025-08')
  assert.equal(shiftMonth('2025-12', 1), '2026-01')
  assert.equal(shiftMonth('2026-03', -1), '2026-02')
  assert.equal(shiftMonth('0001-01', -1), '0001-01')
  assert.equal(shiftMonth('9999-12', 1), '9999-12')
})

test('each month from 1996 to 2036 has no missing dates across three week starts', () => {
  let month = '1996-01'
  while (month <= '2036-12') {
    for (const weekStart of [0, 1, 6]) {
      const days = monthGrid(month, weekStart)
      assert.equal(days.length % 7, 0)
      assert.equal(dayDate(days[0]).getUTCDay(), weekStart)
      assert.equal(new Set(days).size, days.length)
      assert.ok(days.includes(month + '-01'))
      assert.ok(days.includes(dayOffset(shiftMonth(month, 1) + '-01', -1)))
    }
    month = shiftMonth(month, 1)
  }
})

test('inclusive date ranges reject both lengths and blocked interior days', () => {
  assert.equal(checkRange('2024-02-28', '2024-03-01', 3, 3), null)
  assert.equal(checkRange('2024-02-28', '2024-03-01', 1, 2), 'tooLong')
  assert.equal(checkRange('2024-02-28', '2024-02-28', 2, 3), 'tooShort')
  assert.equal(checkRange('2024-02-28', '2024-03-01', 1, 3, (v) => v.endsWith('-29')), 'disabled')
})

test('wheel skips disabled items with directional tie-breaking', () => {
  const items = [{}, { disabled: true }, {}, { disabled: true }]
  assert.equal(closestEnabled(items, 1, 0), 2)
  assert.equal(closestEnabled(items, 1, 2), 0)
  assert.equal(closestEnabled(items, 100, 1), 2)
  assert.equal(closestEnabled([], 0, 0), -1)
  assert.equal(closestEnabled([{ disabled: true }], 0, 0), -1)
  assert.equal(enabledIndex(items, 3, 1), -1)
})

test('time rounds down to the requested minute step and guards malformed input', () => {
  assert.deepEqual(timeParts('23:59', 15), { hours: 23, minutes: 45, step: 15 })
  assert.deepEqual(timeParts('24:00', 0), { hours: 0, minutes: 0, step: 1 })
})
