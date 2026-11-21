export type SnapPoint = number | `${number}%`

export function resolveHeight(point: SnapPoint, available: number) {
  const height = typeof point === 'number' ? point : available * Number.parseFloat(point) / 100
  return Number.isFinite(height) ? Math.max(0, Math.min(height, available)) : 0
}

export function resolveStops(
  points: readonly SnapPoint[] | undefined,
  available: number,
  dynamicHeight?: number,
) {
  const heights = points?.map((point) => resolveHeight(point, available)) ?? []
  if (dynamicHeight !== undefined) heights.push(resolveHeight(dynamicHeight, available))
  return [...new Set(heights.filter((height) => height > 0))].sort((a, b) => a - b)
}

export function positionIndex(heights: readonly number[], available: number, position: number) {
  'worklet'
  if (!heights.length || position >= available) return -1
  const height = available - position
  let nearest = 0
  for (let index = 1; index < heights.length; index += 1) {
    if (Math.abs(heights[index] - height) < Math.abs(heights[nearest] - height)) nearest = index
  }
  return nearest
}
