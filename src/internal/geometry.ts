export function clamp(value: number, min: number, max: number) {
  'worklet'
  return Math.max(min, Math.min(max, value))
}

export function quantize(value: number, min: number, max: number, step: number) {
  'worklet'
  const bounded = clamp(value, min, max)
  if (step <= 0 || bounded === max) return bounded
  return clamp(Number((min + Math.round((bounded - min) / step) * step).toPrecision(14)), min, max)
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
