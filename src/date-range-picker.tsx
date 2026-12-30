import type { ReactNode } from 'react'
import { CalendarGrid } from './calendar.js'
import type { CalendarProps, CalendarDayState } from './calendar.js'
import type { PressableProps } from './pressable.js'
import { checkRange, selectableDay } from './internal/calendar.js'
import type { RangeProblem } from './internal/calendar.js'
import { useControllableState } from './internal/state.js'

export interface DateRange {
  start: string
  end: string | null
}
export type RangeDayState = CalendarDayState & { start: boolean; end: boolean; between: boolean }
export interface DateRangePickerProps extends Omit<CalendarProps, 'value' | 'defaultValue' | 'onValueChange' | 'dayStyle' | 'renderDay'> {
  value?: DateRange | null
  defaultValue?: DateRange | null
  onValueChange?: (range: DateRange | null) => void
  minDays?: number
  maxDays?: number
  onInvalidRange?: (reason: RangeProblem) => void
  dayStyle?: PressableProps<RangeDayState>['style']
  renderDay?: (state: RangeDayState) => ReactNode
  renderSummary?: (state: { value: DateRange | null; clear: () => void }) => ReactNode
}

export function DateRangePicker({
  value, defaultValue = null, onValueChange, minDays = 1, maxDays = Infinity, onInvalidRange,
  dayStyle, renderDay, renderSummary, ...props
}: DateRangePickerProps) {
  const [range, setRange] = useControllableState(value, defaultValue, onValueChange)
  const choose = (date: string) => {
    if (!range || range.end || !selectableDay(range.start, props.min, props.max, props.isDateDisabled)) {
      setRange({ start: date, end: null })
      return
    }
    const start = date < range.start ? date : range.start
    const end = date < range.start ? range.start : date
    const issue = checkRange(start, end, minDays, maxDays, props.isDateDisabled)
    if (issue) onInvalidRange?.(issue)
    else setRange({ start, end })
  }
  const between = (date: string) => Boolean(range?.end && date > range.start && date < range.end)
  const state = (day: CalendarDayState): RangeDayState => ({
    ...day, start: day.date === range?.start, end: day.date === range?.end, between: between(day.date),
  })
  return (
    <>
      {renderSummary?.({ value: range, clear: () => { if (!props.disabled) setRange(null) } })}
      <CalendarGrid
        {...props}
        initialDate={range?.start}
        selected={(date) => date === range?.start || date === range?.end || between(date)}
        choose={choose}
        dayStyle={typeof dayStyle === 'function' ? (day) => dayStyle(state(day)) : dayStyle}
        renderDay={renderDay ? (day) => renderDay(state(day)) : undefined}
      />
    </>
  )
}
