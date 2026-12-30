import { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { Calendar } from '@madreir/react-native-headless-ui/calendar'
import type { CalendarDayState, CalendarProps } from '@madreir/react-native-headless-ui/calendar'
import { DateRangePicker } from '@madreir/react-native-headless-ui/date-range-picker'
import type { DateRange, RangeDayState } from '@madreir/react-native-headless-ui/date-range-picker'
import { DatePicker } from '@madreir/react-native-headless-ui/date-picker'
import { TimePicker } from '@madreir/react-native-headless-ui/time-picker'
import { Pressable } from '@madreir/react-native-headless-ui/pressable'
import { CalendarDays, ChevronLeft, ChevronRight } from './icons'
import { Action, Hint, styles, Txt, useColors, useControlStyles } from './ui'
import { Toggle, useWheel } from './choices'

const shortDate = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })
export function dayLabel(date: string) {
  return shortDate.format(new Date(date + 'T12:00:00Z'))
}
export const initialRange = { start: '2027-04-10', end: '2027-04-13' }
export function tripLabel(range: DateRange | null) {
  if (!range) return 'Choose dates'
  return dayLabel(range.start) + (range.end ? ' – ' + dayLabel(range.end) : ' – …')
}

type Day = CalendarDayState & Partial<Pick<RangeDayState, 'start' | 'end' | 'between'>>

function useDays(connected = false) {
  const c = useColors()
  return {
    testID: 'days', locale: 'en-US', min: '2027-04-01', max: '2027-12-31',
    renderHeader: ({ previous, label, next, canNext, canPrevious }) => (
      <View style={[styles.between, { marginBottom: 8 }]}>
        <Pressable onPress={previous} accessibilityLabel="Previous month" disabled={!canPrevious} style={styles.target}>
          <ChevronLeft size={20} color={canPrevious ? c.ink : c.line} />
        </Pressable>
        <Txt accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit
          style={[styles.title, { flexShrink: 1 }]}>{label}</Txt>
        <Pressable onPress={next} accessibilityLabel="Next month" disabled={!canNext} style={styles.target}>
          <ChevronRight size={20} color={canNext ? c.ink : c.line} />
        </Pressable>
      </View>
    ),
    renderWeekday: (name) => (
      <Hint maxFontSizeMultiplier={1.4} numberOfLines={1} adjustsFontSizeToFit style={{ textAlign: 'center', marginBottom: 7 }}>{name}</Hint>
    ),
    dayStyle: ({ pressed, disabled, between }: Day) => [
      styles.center, { minHeight: 44, marginVertical: 1, borderRadius: between ? 0 : 22,
        backgroundColor: between ? c.tint : pressed ? c.inset : 'transparent', opacity: disabled ? 0.3 : 1 },
    ],
    renderDay: ({ selected, day, between, start, end }: Day) => (
      <>
        {connected && (start || end) && <View style={[StyleSheet.absoluteFill,
          { backgroundColor: c.tint }, start ? { start: '50%' } : { end: '50%' }]} />}
        {selected && !between && <View style={[StyleSheet.absoluteFill, { borderRadius: 21, backgroundColor: c.accent }]} />}
        <Txt maxFontSizeMultiplier={1.8} numberOfLines={1} adjustsFontSizeToFit style={[styles.numeric, { fontSize: 15, fontWeight: selected ? '600' : '400',
          color: between ? c.accent : selected ? c.panel : c.ink }]}>{day}</Txt>
      </>
    ),
  } satisfies CalendarProps
}

function Month() {
  const [day, choose] = useState('2027-04-12')
  return (
    <>
      <Calendar {...useDays()} value={day} onValueChange={choose} isDateDisabled={(date) => date.endsWith('-20')} />
      <Hint>Selected · {day}</Hint>
    </>
  )
}

function Single() {
  const c = useColors()
  const { modal } = useControlStyles()
  return (
    <>
      <Txt style={styles.title}>Depart on</Txt>
      <DatePicker accessibilityLabel="Departure" defaultValue="2027-04-12"
        triggerProps={{ testID: 'pick-day', style: [styles.row, styles.option, { backgroundColor: c.inset, minHeight: 52 }] }}
        renderValue={({ value }) => <><CalendarDays size={20} color={c.accent} /><Txt>{value ?? 'Choose date'}</Txt></>}
        calendarProps={useDays()} backdropStyle={styles.scrim} contentStyle={[modal, { width: '91%' }]}
        renderFooter={({ cancel, confirm, canConfirm }) => (
          <View style={[styles.row, { marginTop: 16 }]}>
            <Action style={styles.flex} secondary onPress={cancel}>Cancel</Action>
            <Action style={styles.flex} disabled={!canConfirm} onPress={confirm}>Apply</Action>
          </View>
        )} />
    </>
  )
}

export function TravelDates({ value, change }: { value: DateRange | null; change: (range: DateRange | null) => void }) {
  const [error, setError] = useState('')
  return (
    <>
      <DateRangePicker {...useDays(Boolean(value?.end))} value={value} minDays={2} maxDays={15}
        onInvalidRange={(reason) => setError(reason === 'tooShort' ? 'Stay at least one night' : 'Stay up to 14 nights')}
        onValueChange={(next) => { setError(''); change(next) }}
        renderSummary={({ clear }) => (
          <View style={styles.between}>
            <Txt style={styles.title}>{tripLabel(value)}</Txt>
            <Pressable accessibilityLabel="Clear dates" style={styles.target} onPress={clear}>
              <Txt style={styles.label} tone="accent">Clear</Txt>
            </Pressable>
          </View>
        )} />
      <Hint tone={error ? 'danger' : 'sub'} accessibilityLiveRegion="polite">
        {error || (value && !value.end ? 'Choose your last day' : 'Choose a stay of 1 to 14 nights.')}
      </Hint>
    </>
  )
}

function Stay() {
  const [value, setValue] = useState<DateRange | null>(initialRange)
  return <TravelDates value={value} change={setValue} />
}

function DepartureTime() {
  const [time, setTime] = useState('09:30')
  const [hour12, setHour12] = useState(false)
  return (
    <>
      <View style={[styles.between, { flexWrap: 'wrap' }]}>
        <Txt style={styles.title}>Depart at</Txt><Txt tone="accent" style={[styles.title, styles.numeric]}>{time}</Txt>
      </View>
      <TimePicker testID="clock" hour12={hour12} minuteStep={5} value={time} onValueChange={setTime}
        wheelProps={{ ...useWheel(), renderItem: ({ label }) => (
          <Txt numberOfLines={1} adjustsFontSizeToFit style={styles.title}>{label}</Txt>
        ) }} separator={<Txt maxFontSizeMultiplier={1.5} style={styles.h2}> ∶ </Txt>} style={{ gap: 6 }} />
      <Toggle label="12-hour clock" checked={hour12} onChange={setHour12} />
    </>
  )
}

export const dates = { calendar: Month, 'date-picker': Single, 'date-range-picker': Stay, 'time-picker': DepartureTime }
