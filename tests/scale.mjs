import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { Client } from '@modelcontextprotocol/client'
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio'
import { localDay, monthGrid, dayOffset, checkRange } from '../dist/internal/calendar.js'
import { sortRows } from '../dist/internal/table.js'
import { visibleTree } from '../dist/internal/tree.js'
import { registry } from '../packages/mcp/src/catalog.mjs'
import queries from './catalog-queries.json' with { type: 'json' }

// Run explicitly after the build with node --test tests/scale.mjs.
// These checks exercise pure data transforms and local stdio. They are not frame rate benchmarks.
test('100,000 rows, stable ties and an unmodified source in both sort directions', () => {
  const count = 100_000
  const rows = Object.freeze(Array.from({ length: count }, (_, id) => ({ id, rank: (id * 73) % 521 })))
  const columns = [{ id: 'rank', compare: (a, b) => a.rank - b.rank }]
  for (const direction of ['asc', 'desc']) {
    const sorted = sortRows(rows, { column: 'rank', direction }, columns)
    assert.equal(sorted.length, count)
    assert.equal(new Set(sorted).size, count)
    sorted.forEach((current, i) => {
      assert.equal(current, rows[current.id])
      if (i === 0) return
      const previous = sorted[i - 1]
      if (previous.rank === current.rank) assert.ok(previous.id < current.id)
      else assert.ok(direction === 'asc' ? previous.rank < current.rank : previous.rank > current.rank)
    })
  }
})

test('50,000 nested rows with a cycle can be collapsed and reopened', () => {
  const count = 50_000
  const rows = Array.from({ length: count }, (_, id) => ({ id: String(id), label: String(id) }))
  for (let i = 0; i < count; i++) rows[i].children = [rows[(i + 1) % count]]
  const expanded = new Set(rows.map(({ id }) => id))
  function check(length) {
    const visible = visibleTree([rows[0]], expanded)
    assert.equal(visible.length, length)
    visible.forEach(({ item, depth }, i) => {
      assert.equal(depth, i)
      assert.equal(item, rows[i])
    })
  }
  check(count)
  expanded.delete('999')
  check(1_000)
  expanded.add('999')
  check(count)
})

test('every month in a Gregorian 400-year cycle across all seven week starts', () => {
  for (let year = 2000; year < 2400; year++) {
    for (let month = 1; month <= 12; month++) {
      const cursor = year + '-' + String(month).padStart(2, '0')
      const last = new Date(Date.UTC(year, month, 0)).getUTCDate()
      const firstWeekday = new Date(Date.UTC(year, month - 1, 1)).getUTCDay()
      for (let start = 0; start < 7; start++) {
        const leading = (firstWeekday - start + 7) % 7
        const fixed = (month + start) % 2 === 0
        const days = monthGrid(cursor, start, fixed)
        assert.equal(days.length, fixed ? 42 : Math.ceil((leading + last) / 7) * 7)
        assert.equal(new Set(days).size, days.length)
        for (let i = 1; i <= last; i++) {
          assert.equal(days[leading + i - 1], cursor + '-' + String(i).padStart(2, '0'))
        }
      }
    }
  }
})

test('device-local today and calendar arithmetic across eight time zones', () => {
  const original = process.env.TZ
  const instant = new Date('2024-01-01T10:20:00Z')
  const zones = {
    'Pacific/Pago_Pago': '2023-12-31', 'America/Los_Angeles': '2024-01-01',
    'America/St_Johns': '2024-01-01', 'Europe/Berlin': '2024-01-01',
    'Asia/Kathmandu': '2024-01-01', 'Asia/Tokyo': '2024-01-01',
    'Australia/Adelaide': '2024-01-01', 'Pacific/Kiritimati': '2024-01-02',
  }
  try {
    for (const [zone, today] of Object.entries(zones)) {
      process.env.TZ = zone
      assert.equal(localDay(instant), today, zone)
      for (const [date, expected] of [['2024-02-28', '2024-02-29'], ['2024-03-10', '2024-03-11'],
        ['2024-10-06', '2024-10-07'], ['2024-10-27', '2024-10-28'], ['2024-11-03', '2024-11-04']]) {
        assert.equal(dayOffset(date, 1), expected, zone)
        assert.equal(dayOffset(expected, -1), date, zone)
        assert.equal(checkRange(date, expected, 2, 2), null)
      }
    }
  } finally {
    if (original === undefined) delete process.env.TZ
    else process.env.TZ = original
  }
})

test('four independent MCP clients resolve the full catalog and search fixtures concurrently', async (t) => {
  const file = fileURLToPath(new URL('../packages/mcp/src/server.mjs', import.meta.url))
  const jobs = registry.items.flatMap((item) => {
    const recipes = [[item.id, item.example, 'code']]
    if (item.hook) recipes.push([item.hook, item.hookExample, 'hook'])
    return recipes.map(([name, example, mode]) => async (client) => {
      const reply = await client.callTool({ name: 'get_component', arguments: { name, includeTypes: false } })
      assert.ok(!reply.isError, name)
      const actual = reply.structuredContent
      assert.equal(actual.id, item.id)
      assert.equal(actual.example, example)
      assert.equal(actual.exampleUrl, registry.demoScheme + '://' + mode + '/' + item.id)
    })
  })
  for (const [query, expected] of queries) {
    jobs.push(async (client) => {
      const reply = await client.callTool({ name: 'search_components', arguments: { query, limit: 1 } })
      assert.ok(!reply.isError, query)
      assert.equal(reply.structuredContent.items[0]?.id, expected, query)
    })
  }
  const sessions = 4
  await Promise.all(Array.from({ length: sessions }, async (_, id) => {
    const client = new Client({ name: 'scale-' + id, version: '1.0.0' })
    try {
      await client.connect(new StdioClientTransport({ command: process.execPath, args: [file] }))
      const work = id % 2 ? jobs.toReversed() : jobs
      for (let i = 0; i < work.length; i += 12) {
        await Promise.all(work.slice(i, i + 12).map((run) => run(client)))
      }
    } finally {
      await client.close()
    }
  }))
  t.diagnostic(jobs.length * sessions + ' local tool calls checked')
})
