import { test } from 'node:test'
import assert from 'node:assert/strict'
import { normalizeCode, codeLength } from '../dist/internal/code.js'
import { incrementNumber, normalizeNumber, parseNumber } from '../dist/internal/number-field.js'
import { insertTags } from '../dist/internal/tags.js'
import { rankItems, highlightParts } from '../dist/internal/search.js'

test('pasted codes remove separators before enforcing the length', () => {
  assert.equal(normalizeCode('０١ ۲-34*56', 6), '012345')
  assert.equal(normalizeCode('ab 2cd!-Z', 5, 'alphanumeric'), 'AB2CD')
  assert.equal(codeLength(NaN), 6)
  assert.equal(codeLength(-2), 1)
  assert.equal(codeLength(Infinity), 6)
})

test('incomplete drafts and ambiguous group separators are rejected', () => {
  for (const draft of ['  ', '−', '1e3', '1,123.45', '..5', '12€', '+.']) assert.equal(parseNumber(draft), null)
  for (const draft of [' -0,5 ', '−0.5', '-.5']) assert.equal(parseNumber(draft), -0.5)
  assert.equal(parseNumber('1,'), 1)
})

test('decimal steps, invalid values and endpoints remain bounded', () => {
  assert.equal(incrementNumber(0.1, 0.2, 0, 1), 0.3)
  assert.equal(incrementNumber(0.9, 0.2, 0, 1), 1)
  assert.equal(incrementNumber(0.1, -0.2, 0, 1), 0)
  assert.equal(normalizeNumber(NaN, 2, 5), 2)
})

test('one step preserves the full range of safe integer quantities', () => {
  const max = Number.MAX_SAFE_INTEGER
  for (const value of [100000000000000, max - 10, -max]) {
    assert.equal(incrementNumber(value, 1, -max, max), value + 1)
  }
  assert.equal(incrementNumber(100000000000000, 0.5, 0, max), 100000000000000.5)
})

test('tags deduplicate in one paste without changing the source', () => {
  const values = Object.freeze(['A'])
  assert.deepEqual(insertTags(values, [' a ', 'b', 'B', '123', '', 'c', 'd'], 3, (v) => !/\d/.test(v)), {
    tags: ['A', 'b', 'c'],
    rejected: [{ tag: 'a', reason: 'duplicate' }, { tag: 'B', reason: 'duplicate' },
      { tag: '123', reason: 'invalid' }, { tag: 'd', reason: 'limit' }],
  })
})

test('matching uses all words, with exact and prefix matches before keywords', () => {
  const data = [
    { label: 'Order', keywords: ['coffee', 'cafe'] }, { label: 'New café' },
    { label: 'Cafe late' }, { label: 'CAFÉ' }, { label: 'Library' },
  ]
  assert.deepEqual(rankItems(data, 'cafe').map((i) => i.label), ['CAFÉ', 'Cafe late', 'New café', 'Order'])
  assert.deepEqual(rankItems(data, 'order coffee'), [data[0]])
  assert.equal(rankItems(data, ' '), data)
})

test('highlight retains source offsets after accents, emoji and literal regex characters', () => {
  const text = '🎵 Cafe\u0301 (Café) [1].*'
  const result = highlightParts(text, ['ca', 'cafe', '.*', '🎵'])
  assert.deepEqual(result.filter((part) => part.match).map((part) => part.text), ['🎵', 'Cafe\u0301', 'Café', '.*'])
  assert.equal(result.map((part) => part.text).join(''), text)
  assert.deepEqual(highlightParts(text, ''), [{ text, match: false }])
})
