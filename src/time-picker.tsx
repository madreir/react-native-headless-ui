import { useMemo } from 'react'
import type { ReactNode } from 'react'
import { View } from 'react-native'
import type { ViewProps } from 'react-native'
import { WheelPicker } from './wheel-picker.js'
import type { WheelPickerProps } from './wheel-picker.js'
import { useControllableState } from './internal/state.js'
import { timeParts } from './internal/wheel.js'
import { createPart } from './internal/parts.js'

const RootPart = createPart('TimePicker.root', 'View', View)

type Column = 'hours' | 'minutes' | 'period'
export interface TimePickerProps extends Omit<ViewProps, 'children'> {
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  minuteStep?: number
  hour12?: boolean
  disabled?: boolean
  labels?: Partial<Record<Column | 'am' | 'pm', string>>
  separator?: ReactNode
  wheelProps?: Pick<WheelPickerProps, 'style' | 'visibleItems' | 'itemHeight' | 'indicatorStyle' | 'textStyle' | 'itemStyle' | 'renderItem'>
}
const two = (n: number) => String(n).padStart(2, '0')
const item = (n: number) => ({ value: two(n), label: two(n) })

export function TimePicker({
  value, defaultValue = '00:00', onValueChange, minuteStep = 1, hour12 = false,
  disabled, labels, separator, wheelProps, style, ...props
}: TimePickerProps) {
  const [selected, setSelected] = useControllableState(value, defaultValue, onValueChange)
  const { hours, minutes, step } = timeParts(selected, minuteStep)
  const hourItems = useMemo(() => Array.from({ length: hour12 ? 12 : 24 }, (_, i) => item(hour12 ? i + 1 : i)), [hour12])
  const minuteItems = useMemo(() => Array.from({ length: Math.ceil(60 / step) }, (_, i) => item(i * step)), [step])
  const pm = hours >= 12
  const update = (h: number, m: number) => setSelected(two(h) + ':' + two(m))
  const shared = { ...wheelProps, disabled, style: [{ flex: 1 }, wheelProps?.style] }
  return (
    <RootPart {...props} style={[{ flexDirection: 'row', alignItems: 'center', direction: 'ltr' }, style]}>
      <WheelPicker {...shared} testID={props.testID && props.testID + '-hours'}
        accessibilityLabel={labels?.hours ?? 'Hours'} options={hourItems}
        value={two(hour12 ? hours % 12 || 12 : hours)}
        onValueChange={(hour) => update(hour12 ? Number(hour) % 12 + (pm ? 12 : 0) : Number(hour), minutes)} />
      {separator}
      <WheelPicker {...shared} testID={props.testID && props.testID + '-minutes'}
        accessibilityLabel={labels?.minutes ?? 'Minutes'} options={minuteItems}
        value={two(minutes)} onValueChange={(minute) => update(hours, Number(minute))} />
      {hour12 && (
        <WheelPicker {...shared} testID={props.testID && props.testID + '-period'}
          accessibilityLabel={labels?.period ?? 'Period'} options={[
          { value: 'am', label: labels?.am ?? 'AM' }, { value: 'pm', label: labels?.pm ?? 'PM' },
        ]} value={pm ? 'pm' : 'am'} onValueChange={(period) => update(hours % 12 + (period === 'pm' ? 12 : 0), minutes)} />
      )}
    </RootPart>
  )
}
