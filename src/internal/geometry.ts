export function clamp(value: number, min: number, max: number) {
  'worklet'
  return Math.max(min, Math.min(max, value))
}

export function numberBounds(min: number, max: number, defaultMin = 0, defaultMax = 100) {
  const a = Number.isFinite(min) ? min : defaultMin
  const b = Number.isFinite(max) ? max : defaultMax
  return { low: Math.min(a, b), high: Math.max(a, b) }
}

// Drop arithmetic noise such as 0.1 + 0.2 without rounding large quantities
// to tens or hundreds. Subtraction across zero needs the scale of the inputs.
export function stepSum(base: number, delta: number) {
  'worklet'
  const value = base + delta
  if (Number.isInteger(value)) return value
  if (Math.abs(value) <= Number.EPSILON * Math.max(Math.abs(base), Math.abs(delta))) return 0
  const rounded = Number(value.toPrecision(14))
  return Math.abs(rounded - value) <= Number.EPSILON * 4 * Math.abs(value) ? rounded : value
}

export function quantize(value: number, min: number, max: number, step: number) {
  'worklet'
  const bounded = clamp(value, min, max)
  if (!(step > 0) || !Number.isFinite(step) || bounded === max) return bounded
  const stop = clamp(stepSum(min, Math.round((bounded - min) / step) * step), min, max)
  // The maximum is itself a stop even when the last interval is shorter.
  return max - bounded <= bounded - stop ? max : stop
}

export function mod(value: number, modulus: number) {
  'worklet'
  return ((value % modulus) + modulus) % modulus
}

export function nearestPoint(points: readonly number[], value: number) {
  'worklet'
  return points.reduce((nearest, point) =>
    Math.abs(point - value) < Math.abs(nearest - value) ? point : nearest,
  points[0] ?? value)
}

// A final, shorter interval is allowed. From that endpoint a decrement must land
// on the preceding grid point (e.g. 10 → 9 when step is 3), not jump over it.
export function stepValue(value: number, direction: -1 | 1, min: number, max: number, step: number) {
  'worklet'
  if (!(step > 0) || !Number.isFinite(step)) return clamp(value + direction * (max - min) / 100, min, max)
  const raw = (value - min) / step
  const nearest = Math.round(raw)
  // Subtracting a nonzero origin and dividing by a small step amplifies
  // floating point error. Compare the stops in the original coordinates.
  const tolerance = Math.min(step / 4, Number.EPSILON * 4 * Math.max(Math.abs(min), Math.abs(value)))
  const offset = Math.abs(stepSum(min, nearest * step) - value) <= tolerance ? nearest : raw
  const index = direction > 0 ? Math.floor(offset) + 1 : Math.ceil(offset) - 1
  return clamp(stepSum(min, index * step), min, max)
}
