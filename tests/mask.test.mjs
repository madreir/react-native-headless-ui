import { test } from 'node:test'
import assert from 'node:assert/strict'
import { compileMask, editMask, projectMask } from '../dist/internal/mask.js'

test('mask accepts formatted paste with a literal country code and local digits', () => {
  const pattern = compileMask('+1 (###) ###-####')
  const result = editMask(projectMask('', pattern), '+1 (０١۲) 345-6789', pattern)
  assert.equal(result.raw, '0123456789')
  assert.equal(result.text, '+1 (012) 345-6789')
  assert.equal(result.caret, result.text.length)
  assert.equal(result.complete, true)
})

test('mask preserves escaped literals and adds its suffix only on completion', () => {
  const pattern = compileMask('\\A-##/AA*\\#')
  const start = projectMask('2a8w', pattern)
  assert.equal(start.text, 'A-28/w')
  assert.equal(start.complete, false)
  const full = editMask(start, 'A-28/wZ0', pattern)
  assert.equal(full.text, 'A-28/wZ0#')
  assert.equal(full.raw, '28wZ0')
  assert.equal(editMask(full, 'A-28/wZ0', pattern).text, 'A-28/wZ')
  assert.equal(projectMask('abc', compileMask('---')).complete, false)
})

test('backspace and forward delete act on opposite sides of punctuation', () => {
  const pattern = compileMask('## ##')
  const value = projectMask('1234', pattern)
  const left = editMask(value, '1234', pattern, { start: 3 })
  assert.equal(left.raw, '134')
  assert.equal(left.caret, 1)
  const right = editMask(value, '1234', pattern, { start: 2 })
  assert.equal(right.raw, '124')
  assert.equal(right.caret, 3)
  const replacement = editMask(value, '12 94', pattern, { start: 3, end: 4 })
  assert.equal(replacement.raw, '1294')
  assert.equal(replacement.caret, 4)
})

test('a mask can be typed and erased repeatedly without storing its separators', () => {
  for (const [pattern, raw] of [['### ### ##', '12345678'], ['(##) ###-##', '2255212'], ['AA-####', 'ab5301']]) {
    const mask = compileMask(pattern)
    let current = projectMask('', mask)
    for (let i = 0; i < raw.length; i++) {
      current = editMask(current, current.text + raw[i], mask)
      assert.equal(current.raw, raw.slice(0, i + 1))
    }
    assert.ok(current.complete)
    for (let i = raw.length - 1; i >= 0; i--) {
      current = editMask(current, current.text.slice(0, -1), mask)
      assert.equal(current.raw, raw.slice(0, i))
    }
    assert.equal(current.text, '')
  }
})
