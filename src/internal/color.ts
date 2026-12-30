import { clamp, mod } from './geometry.js'

export interface ColorChannels {
  hue: number
  saturation: number
  brightness: number
  alpha: number
}

export function parseHexColor(input: string): ColorChannels | null {
  let hex = input.trim().replace(/^#/, '')
  if (![3, 4, 6, 8].includes(hex.length) || !/^[0-9a-f]+$/i.test(hex)) return null
  if (hex.length <= 4) hex = [...hex].map((c) => c + c).join('')
  const byte = (offset: number) => Number.parseInt(hex.slice(offset, offset + 2), 16) / 255
  const r = byte(0), g = byte(2), b = byte(4)
  const max = Math.max(r, g, b)
  const span = max - Math.min(r, g, b)
  const angle = !span ? 0 : max === r ? (g - b) / span : max === g ? 2 + (b - r) / span : 4 + (r - g) / span
  return {
    hue: mod(angle * 60, 360), saturation: max ? span / max * 100 : 0,
    brightness: max * 100, alpha: hex.length === 8 ? byte(6) * 100 : 100,
  }
}

export function normalizeColor(value: ColorChannels): ColorChannels {
  const within = (n: number, max: number, fallback = 0) => Number.isFinite(n) ? clamp(n, 0, max) : fallback
  return {
    hue: within(value.hue, 360), saturation: within(value.saturation, 100),
    brightness: within(value.brightness, 100), alpha: within(value.alpha, 100, 100),
  }
}

export function colorToHex(value: ColorChannels) {
  const { hue, saturation, brightness, alpha } = normalizeColor(value)
  const v = brightness / 100
  const encode = (n: number) => Math.round(n * 255).toString(16).padStart(2, '0')
  const channel = (offset: number) => {
    const k = (offset + hue / 60) % 6
    return encode(v * (1 - saturation / 100 * Math.max(0, Math.min(k, 4 - k, 1))))
  }
  const opacity = encode(alpha / 100)
  return ('#' + channel(5) + channel(3) + channel(1) + (opacity === 'ff' ? '' : opacity)).toUpperCase()
}
