import { clamp, quantize, stepSum, stepValue } from './geometry.js'

export type Range = readonly [number, number]
export type Thumb = 0 | 1

export function constrainThumb(
  index: Thumb, candidate: number, other: number, min: number, max: number, step: number, gap: number,
) {
  'worklet'
  const next = quantize(candidate, min, max, step)
  const limit = stepSum(other, index === 0 ? -gap : gap)
  if (index === 0 && next > limit) {
    if (step <= 0) return clamp(limit, min, max)
    const grid = quantize(limit, min, max, step)
    return grid <= limit ? grid : stepValue(grid, -1, min, max, step)
  }
  if (index === 1 && next < limit) {
    if (step <= 0) return clamp(limit, min, max)
    const grid = quantize(limit, min, max, step)
    return grid >= limit ? grid : stepValue(grid, 1, min, max, step)
  }
  return next
}

export function normalizeRange(range: Range, min: number, max: number, step: number, gap: number): Range {
  'worklet'
  const a = Number.isFinite(range[0]) ? range[0] : min
  const b = Number.isFinite(range[1]) ? range[1] : max
  const lower = constrainThumb(0, Math.min(a, b), max, min, max, step, gap)
  return [lower, constrainThumb(1, Math.max(a, b), lower, min, max, step, gap)]
}

export function nearestThumb(point: number, range: Range, direction = 0): Thumb {
  'worklet'
  if (range[0] === range[1] && direction !== 0) return direction < 0 ? 0 : 1
  return point < (range[0] + range[1]) / 2 ? 0 : 1
}
