const dayMs = 86400000
const firstMonth = '0001-01'
const lastMonth = '9999-12'

export function localDay(date = new Date()) {
  return [String(date.getFullYear()).padStart(4, '0'), two(date.getMonth() + 1), two(date.getDate())].join('-')
}

export function two(value: number) {
  return String(value).padStart(2, '0')
}

export function dayDate(value: string) {
  return new Date(value + 'T12:00:00.000Z')
}

export function isDay(value: string | null | undefined): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000')) return false
  const date = dayDate(value)
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
}

export function selectableDay(
  date: string | null, min?: string, max?: string, disabled?: (date: string) => boolean,
): date is string {
  return isDay(date) && (!isDay(min) || date >= min) && (!isDay(max) || date <= max) && !disabled?.(date)
}

export function weekStart(value: number) {
  return Number.isFinite(value) ? ((Math.trunc(value) % 7) + 7) % 7 : 1
}

export function dayOffset(value: string, count: number) {
  return new Date(dayDate(value).getTime() + count * dayMs).toISOString().slice(0, 10)
}

export function coerceMonth(month: string, min?: string, max?: string) {
  const lower = isDay(min) ? min.slice(0, 7) : firstMonth
  const upper = isDay(max) ? max.slice(0, 7) : lastMonth
  const current = isDay(month + '-01') ? month : localDay().slice(0, 7)
  return lower > upper || current < lower ? lower : current > upper ? upper : current
}

export function shiftMonth(month: string, step: number) {
  const first = dayDate(month + '-01')
  first.setUTCMonth(first.getUTCMonth() + step)
  if (first.getUTCFullYear() < 1) return firstMonth
  if (first.getUTCFullYear() > 9999) return lastMonth
  return first.toISOString().slice(0, 7)
}

export function monthGrid(month: string, weekStartsOn = 1, fixedWeeks = false) {
  const first = month + '-01'
  const start = weekStart(weekStartsOn)
  const leading = (dayDate(first).getUTCDay() - start + 7) % 7
  const last = dayDate(first)
  last.setUTCMonth(last.getUTCMonth() + 1, 0)
  const count = fixedWeeks ? 42 : Math.ceil((leading + last.getUTCDate()) / 7) * 7
  return Array.from({ length: count }, (_, i) => dayOffset(first, i - leading))
}

export type RangeProblem = 'tooShort' | 'tooLong' | 'disabled'
export function checkRange(
  from: string, to: string, minDays: number, maxDays: number, disabled?: (date: string) => boolean,
): RangeProblem | null {
  const count = (dayDate(to).getTime() - dayDate(from).getTime()) / dayMs + 1
  if (count < minDays) return 'tooShort'
  if (count > maxDays) return 'tooLong'
  if (disabled) {
    for (let i = 0; i < count; i++) {
      if (disabled(dayOffset(from, i))) return 'disabled'
    }
  }
  return null
}
