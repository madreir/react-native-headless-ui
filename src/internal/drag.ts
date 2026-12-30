import { clamp } from './geometry.js'

export function splitBounds(size: number, minFirst: number, minSecond: number) {
  const first = Number.isFinite(minFirst) ? Math.max(0, minFirst) : 0
  const second = Number.isFinite(minSecond) ? Math.max(0, minSecond) : 0
  if (size <= 0) return { min: 0, max: 1 }
  if (first + second >= size) {
    const ratio = first / (first + second)
    return { min: ratio, max: ratio }
  }
  return { min: first / size, max: 1 - second / size }
}

export function moveItem<T>(items: readonly T[], from: number, to: number): readonly T[] {
  if (from === to || !Number.isInteger(from) || !Number.isInteger(to)
    || from < 0 || from >= items.length || to < 0 || to >= items.length) return items
  const next = [...items]
  const [moved] = next.splice(from, 1)
  next.splice(to, 0, moved)
  return next
}

export function dragOffset(index: number, source: number, destination: number, height: number) {
  'worklet'
  if (source < 0 || index === source) return 0
  if (source < index && index <= destination) return -height
  if (source > index && index >= destination) return height
  return 0
}

export function zoomLimit(value: number, extent: number, scale: number) {
  'worklet'
  const limit = Math.max(0, (scale - 1) * extent / 2)
  return clamp(value, -limit, limit)
}

export function zoomOffset(
  focal: number, originalFocal: number, extent: number, previous: number, startScale: number, scale: number,
) {
  'worklet'
  return zoomLimit(focal - extent / 2 - (originalFocal - extent / 2 - previous) * scale / startScale, extent, scale)
}
