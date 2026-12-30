import { test } from 'node:test'
import assert from 'node:assert/strict'
import { pageModel } from '../dist/internal/pages.js'
import { visibleTree } from '../dist/internal/tree.js'
import { cycleSort, sortRows } from '../dist/internal/table.js'

test('pagination limits work even if the dataset contains billions of pages', () => {
  const count = 10 ** 10
  assert.deepEqual(pageModel(count, 20).tokens, [1, 'before', 19, 20, 21, 'after', count])
  assert.deepEqual(pageModel(0, 7).tokens, [])
  assert.deepEqual(pageModel(7, 4).tokens, [1, 2, 3, 4, 5, 6, 7])
  assert.equal(pageModel(7, 100).current, 7)
  assert.equal(pageModel(-2, NaN).current, 0)
})

test('pagination tokens remain ordered and every gap skips at least two pages', () => {
  for (let count = 1; count <= 80; count++) {
    for (let current = 1; current <= count; current++) {
      const { tokens } = pageModel(count, current, current % 4, current % 3)
      assert.ok(tokens.includes(1) && tokens.includes(current) && tokens.includes(count))
      for (let i = 1; i < tokens.length; i++) {
        const a = tokens[i - 1]
        const b = tokens[i]
        if (typeof b !== 'number') assert.ok(tokens[i + 1] - a > 2)
        else if (typeof a === 'number') assert.equal(a + 1, b)
      }
    }
  }
})

test('tree traversal handles cyclic input and hidden descendants', () => {
  const root = { id: 'a', children: [] }
  root.children.push({ id: 'b', children: [root] }, { id: 'c' })
  assert.equal(visibleTree([root], new Set()).length, 1)
  assert.deepEqual(visibleTree([root], new Set(['a', 'b'])).map((row) => [row.item.id, row.depth]), [['a', 0], ['b', 1], ['c', 1]])
})

test('table sorting is stable in either direction and leaves caller-owned data intact', () => {
  const rows = Object.freeze([{ id: 'a', rank: 2 }, { id: 'b', rank: 1 }, { id: 'c', rank: 2 }])
  const columns = [{ id: 'rank', compare: (a, b) => a.rank - b.rank }]
  const asc = cycleSort(null, 'rank')
  const desc = cycleSort(asc, 'rank')
  assert.deepEqual(sortRows(rows, asc, columns).map((a) => a.id), ['b', 'a', 'c'])
  assert.deepEqual(sortRows(rows, desc, columns).map((a) => a.id), ['a', 'c', 'b'])
  assert.equal(sortRows(rows, cycleSort(desc, 'rank'), columns), rows)
  assert.equal(sortRows(rows, asc, []), rows)
})
