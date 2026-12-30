import { clamp, stepSum } from './geometry.js'

export function normalizeNumber(value: number, min: number, max: number) {
  return clamp(Number.isFinite(value) ? value : 0, min, max)
}

export function parseNumber(text: string) {
  const clean = text.trim().replace(/\u2212/g, '-').replace(',', '.')
  if (!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(clean)) return null
  const parsed = Number(clean)
  return Number.isFinite(parsed) ? parsed : null
}

export function incrementNumber(value: number, step: number, min: number, max: number) {
  return clamp(stepSum(value, step), min, max)
}
