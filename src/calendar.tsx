import { useMemo } from 'react'
import type { ReactNode } from 'react'
import { Text, View } from 'react-native'
import type { StyleProp, TextStyle, ViewProps, ViewStyle } from 'react-native'
import { coerceMonth, dayDate, dayOffset, isDay, localDay, monthGrid, shiftMonth, weekStart } from './internal/calendar.js'
import { useControllableState } from './internal/state.js'
import { Pressable, StatefulPressable } from './pressable.js'
import type { PressableProps, PressState } from './pressable.js'
import { createPart } from './internal/parts.js'

const RootPart = createPart('Calendar.root', 'View', View)
const HeaderPart = createPart('Calendar.header', 'View', View)
const PreviousLabelPart = createPart('Calendar.previousLabel', 'Text', Text)
const TitlePart = createPart('Calendar.title', 'Text', Text)
const NextLabelPart = createPart('Calendar.nextLabel', 'Text', Text)
const WeekdaysPart = createPart('Calendar.weekdays', 'View', View)
const WeekdayPart = createPart('Calendar.weekday', 'View', View)
const WeekdayLabelPart = createPart('Calendar.weekdayLabel', 'Text', Text)
const WeekPart = createPart('Calendar.week', 'View', View)
const DayLabelPart = createPart('Calendar.dayLabel', 'Text', Text)
const SpacerPart = createPart('Calendar.spacer', 'View', View)

export interface CalendarHeaderState {
  month: string
  label: string
  previous: () => void
  next: () => void
  canPrevious: boolean
  canNext: boolean
  goTo: (month: string) => void
}

export interface CalendarDay {
  date: string
  day: number
  label: string
  today: boolean
  outside: boolean
  selected: boolean
  disabled: boolean
}
export type CalendarDayState = PressState & CalendarDay

export interface CalendarOptions {
  value?: string | null
  defaultValue?: string | null
  onValueChange?: (date: string) => void
  month?: string
  defaultMonth?: string
  onMonthChange?: (month: string) => void
  min?: string
  max?: string
  isDateDisabled?: (date: string) => boolean
  disabled?: boolean
  locale?: string
  today?: string
  weekStartsOn?: number
  fixedWeeks?: boolean
  showOutsideDays?: boolean
}

export interface CalendarProps extends Omit<ViewProps, 'children'>, CalendarOptions {
  nextLabel?: string
  previousLabel?: string
  headerStyle?: StyleProp<ViewStyle>
  weekStyle?: StyleProp<ViewStyle>
  dayStyle?: PressableProps<CalendarDayState>['style']
  textStyle?: StyleProp<TextStyle>
  renderHeader?: (state: CalendarHeaderState) => ReactNode
  renderWeekday?: (label: string, index: number) => ReactNode
  renderDay?: (state: CalendarDayState) => ReactNode
}

function useSelection({ value, defaultValue = null, onValueChange }: CalendarOptions) {
  const [selected, choose] = useControllableState<string | null>(value, defaultValue, (next) => {
    if (next !== null) onValueChange?.(next)
  })
  return { initialDate: selected, selected: (date: string) => date === selected, choose }
}

export function useCalendar(options: CalendarOptions = {}) {
  const selection = useSelection(options)
  const grid = useGrid({ ...options, ...selection })
  return { value: selection.initialDate, ...grid }
}

export function Calendar({ value, defaultValue, onValueChange, ...props }: CalendarProps) {
  const selection = useSelection({ value, defaultValue, onValueChange })
  return <CalendarGrid {...props} {...selection} />
}

export interface CalendarGridProps extends Omit<CalendarProps, 'value' | 'defaultValue' | 'onValueChange'> {
  initialDate?: string | null
  selected: (date: string) => boolean
  choose: (date: string) => void
}

function useGrid({
  initialDate, selected, choose, month, defaultMonth, onMonthChange, min, max, isDateDisabled,
  locale, today = localDay(), weekStartsOn = 1, fixedWeeks, showOutsideDays, disabled = false,
}: CalendarGridProps) {
  const [cursor, setCursor] = useControllableState(month, defaultMonth ?? (initialDate || today).slice(0, 7), onMonthChange)
  const current = coerceMonth(cursor, min, max)
  const lower = isDay(min) ? min : undefined
  const upper = isDay(max) ? max : undefined
  const days = useMemo(() => monthGrid(current, weekStartsOn, fixedWeeks), [current, weekStartsOn, fixedWeeks])
  const formats = useMemo(() => ({
    month: new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric', timeZone: 'UTC', calendar: 'gregory' }),
    day: new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC', calendar: 'gregory' }),
    weekday: new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'UTC' }),
  }), [locale])
  const label = formats.month.format(dayDate(current + '-01'))
  const prev = coerceMonth(shiftMonth(current, -1), min, max)
  const next = coerceMonth(shiftMonth(current, 1), min, max)
  const goTo = (candidate: string) => {
    if (disabled || !isDay(candidate + '-01')) return
    const target = coerceMonth(candidate, min, max)
    if (target !== current) setCursor(target)
  }
  const header: CalendarHeaderState = {
    month: current, label, goTo,
    previous: () => goTo(prev), next: () => goTo(next),
    canPrevious: !disabled && current !== prev, canNext: !disabled && current !== next,
  }
  const weekdays = useMemo(() => Array.from({ length: 7 }, (_, index) => {
    const weekday = (weekStart(weekStartsOn) + index) % 7
    return formats.weekday.format(dayDate(dayOffset('2023-01-01', weekday)))
  }), [formats, weekStartsOn])
  const weeks = Array.from({ length: days.length / 7 }, (_, row) =>
    days.slice(row * 7, row * 7 + 7).map((date): CalendarDay | null => {
      const outside = !date.startsWith(current + '-')
      if ((outside && !showOutsideDays) || !isDay(date)) return null
      return {
        date, day: Number(date.slice(-2)), label: formats.day.format(dayDate(date)),
        today: today === date, outside, selected: selected(date),
        disabled: Boolean(disabled || (lower && date < lower) || (upper && date > upper) || isDateDisabled?.(date)),
      }
    }))
  const dayProps = (day: CalendarDay) => ({
    accessibilityRole: 'button',
    accessibilityLabel: day.label,
    accessibilityState: { selected: day.selected },
    disabled: day.disabled,
    onPress: () => {
      if (day.disabled) return
      if (day.outside) goTo(day.date.slice(0, 7))
      choose(day.date)
    },
  } as const)
  return { header, weekdays, weeks, dayProps }
}

export function CalendarGrid({
  initialDate, selected, choose, month, defaultMonth, onMonthChange, min, max, isDateDisabled,
  locale, today, weekStartsOn, fixedWeeks, showOutsideDays, disabled,
  nextLabel = 'Next month', previousLabel = 'Previous month',
  headerStyle, weekStyle, dayStyle, textStyle, renderHeader, renderWeekday, renderDay, ...props
}: CalendarGridProps) {
  const { header, weekdays, weeks, dayProps } = useGrid({
    initialDate, selected, choose, month, defaultMonth, onMonthChange, min, max, isDateDisabled,
    locale, today, weekStartsOn, fixedWeeks, showOutsideDays, disabled,
  })
  return (
    <RootPart {...props}>
      {renderHeader ? renderHeader(header) : (
        <HeaderPart style={[{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, headerStyle]}>
          <Pressable part="Calendar.previous" onPress={header.previous} disabled={!header.canPrevious} accessibilityLabel={previousLabel}>
            <PreviousLabelPart style={textStyle}>‹</PreviousLabelPart>
          </Pressable>
          <TitlePart style={textStyle} accessibilityLiveRegion="polite" accessibilityRole="header">{header.label}</TitlePart>
          <Pressable part="Calendar.next" onPress={header.next} disabled={!header.canNext} accessibilityLabel={nextLabel}>
            <NextLabelPart style={textStyle}>›</NextLabelPart>
          </Pressable>
        </HeaderPart>
      )}
      <WeekdaysPart style={[{ flexDirection: 'row' }, weekStyle]}>
        {weekdays.map((weekday, index) => (
          <WeekdayPart key={index} style={{ flex: 1 }}>
            {renderWeekday ? renderWeekday(weekday, index) : <WeekdayLabelPart style={textStyle}>{weekday}</WeekdayLabelPart>}
          </WeekdayPart>
        ))}
      </WeekdaysPart>
      {weeks.map((week, row) => (
        <WeekPart key={row} style={[{ flexDirection: 'row' }, weekStyle]}>
          {week.map((day, index) => day ? (
            <StatefulPressable part="Calendar.day"
              key={day.date} {...dayProps(day)} getState={(state) => ({ ...state, ...day })}
              testID={props.testID && props.testID + '-' + day.date}
              style={(state) => [{ flex: 1 }, typeof dayStyle === 'function' ? dayStyle(state) : dayStyle]}
            >
              {renderDay ?? <DayLabelPart style={textStyle}>{day.day}</DayLabelPart>}
            </StatefulPressable>
          ) : <SpacerPart style={{ flex: 1 }} key={index} />)}
        </WeekPart>
      ))}
    </RootPart>
  )
}
