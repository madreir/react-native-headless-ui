import { clamp } from './geometry.js'

export interface WheelOption {
  value: string
  label: string
  disabled?: boolean
}

export function enabledIndex(items: readonly WheelOption[], index: number, direction: -1 | 1) {
  for (let cursor = index; cursor >= 0 && cursor < items.length; cursor += direction) {
    if (!items[cursor].disabled) return cursor
  }
  return -1
}

export function closestEnabled(items: readonly WheelOption[], target: number, previous: number) {
  const index = clamp(Math.round(target), 0, items.length - 1)
  const before = enabledIndex(items, index, -1)
  const after = enabledIndex(items, index, 1)
  if (before < 0) return after
  if (after < 0) return before
  const difference = Math.abs(target - before) - Math.abs(target - after)
  if (difference === 0) return target < previous ? before : after
  return difference < 0 ? before : after
}

export function timeParts(value: string, minuteStep: number) {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value)
  const hours = match ? Number(match[1]) : 0
  const minutes = match ? Number(match[2]) : 0
  const step = Number.isInteger(minuteStep) && minuteStep > 0 && minuteStep <= 60 ? minuteStep : 1
  return { hours, minutes: minutes - minutes % step, step }
}
