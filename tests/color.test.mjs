import { test } from 'node:test'
import assert from 'node:assert/strict'
import { colorToHex, parseHexColor } from '../dist/internal/color.js'

test('color conversion round-trips every 4-bit RGB triplet and all alpha bytes', () => {
  for (let i = 0; i <= 4095; i++) {
    const hex = i.toString(16).padStart(3, '0')
    const expected = '#' + [...hex].map((c) => c + c).join('').toUpperCase()
    assert.equal(colorToHex(parseHexColor(hex)), expected)
  }
  for (let i = 0; i < 256; i++) {
    const alpha = i.toString(16).padStart(2, '0').toUpperCase()
    assert.equal(colorToHex(parseHexColor('#3D5A78' + alpha)), '#3D5A78' + (i === 255 ? '' : alpha))
  }
})

test('color parsing rejects malformed text and normalizes channel bounds', () => {
  for (const text of ['', 'green', '#2', '##F24', '#FFEEXX', '#12345']) assert.equal(parseHexColor(text), null)
  assert.equal(colorToHex({ hue: 360, saturation: 150, brightness: 100, alpha: -1 }), '#FF000000')
  assert.equal(colorToHex({ hue: 120, saturation: 100, brightness: 100, alpha: NaN }), '#00FF00')
  assert.equal(colorToHex(parseHexColor('#0F08')), '#00FF0088')
})
