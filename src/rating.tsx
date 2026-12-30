import type { ReactNode } from 'react'
import { Text, View } from 'react-native'
import type { ViewProps } from 'react-native'
import { clamp } from './internal/geometry.js'
import { isDisabled, useControllableState } from './internal/state.js'
import { StatefulPressable } from './pressable.js'
import type { PressableProps, PressState } from './pressable.js'
import { createPart } from './internal/parts.js'

const RootPart = createPart('Rating.root', 'View', View)
const LabelPart = createPart('Rating.label', 'Text', Text)

export type RatingItemState = PressState & { value: number; filled: boolean }
export interface RatingOptions {
  accessibilityLabel: string
  value?: number
  defaultValue?: number
  onValueChange?: (value: number) => void
  max?: number
  allowClear?: boolean
  disabled?: boolean
  readOnly?: boolean
  onAccessibilityAction?: ViewProps['onAccessibilityAction']
}

export interface RatingProps extends Omit<ViewProps, 'children' | keyof RatingOptions>, RatingOptions {
  itemStyle?: PressableProps<RatingItemState>['style']
  renderItem?: (state: RatingItemState) => ReactNode
}

export function useRating({
  value, defaultValue = 0, onValueChange, max = 5, disabled = false, readOnly = false,
  allowClear = false, accessibilityLabel, onAccessibilityAction,
}: RatingOptions) {
  const count = Number.isFinite(max) ? clamp(Math.floor(max), 1, 100) : 5
  const [raw, setValue] = useControllableState(value, defaultValue, onValueChange)
  const current = Number.isFinite(raw) ? clamp(Math.round(raw), 0, count) : 0
  const locked = disabled || readOnly
  const rootProps: Required<Pick<ViewProps,
    'accessible' | 'accessibilityRole' | 'accessibilityLabel' | 'accessibilityActions' |
    'accessibilityValue' | 'accessibilityState' | 'onAccessibilityAction'
  >> = {
    accessible: true,
    accessibilityLabel,
    accessibilityRole: readOnly ? 'text' : 'adjustable',
    accessibilityState: { disabled },
    accessibilityValue: { min: 0, max: count, now: current, text: current + ' / ' + count },
    accessibilityActions: locked ? [] : [{ name: 'increment' }, { name: 'decrement' }],
    onAccessibilityAction: (event) => {
      if (locked) return
      const action = event.nativeEvent.actionName
      if (action === 'increment' && current < count) setValue(current + 1)
      if (action === 'decrement' && current > (allowClear ? 0 : 1)) setValue(current - 1)
      onAccessibilityAction?.(event)
    },
  }
  const itemProps = (item: number) => {
    const disabled = locked || !Number.isInteger(item) || item < 1 || item > count
    return {
      accessible: false, importantForAccessibility: 'no-hide-descendants', disabled,
      onPress: () => { if (!disabled) setValue(allowClear && item === current ? 0 : item) },
    } as const
  }
  return { value: current, max: count, rootProps, itemProps }
}

export function Rating({
  value, defaultValue, onValueChange, max, disabled, readOnly, allowClear,
  accessibilityLabel, onAccessibilityAction, itemStyle, renderItem, style, ...props
}: RatingProps) {
  const rating = useRating({
    value, defaultValue, onValueChange, max, disabled: disabled ?? isDisabled(props),
    readOnly, allowClear, accessibilityLabel, onAccessibilityAction,
  })
  return (
    <RootPart
      {...props} {...rating.rootProps}
      accessibilityState={{ ...props.accessibilityState, ...rating.rootProps.accessibilityState }}
      accessibilityValue={{ ...rating.rootProps.accessibilityValue, ...props.accessibilityValue }}
      style={[{ flexDirection: 'row' }, style]}
    >
      {Array.from({ length: rating.max }, (_, i) => {
        const filled = rating.value > i
        return (
          <StatefulPressable part="Rating.item"
            key={i} {...rating.itemProps(i + 1)} style={itemStyle}
            getState={(state) => ({ ...state, value: i + 1, filled })}
          >
            {renderItem ?? <LabelPart>{filled ? '★' : '☆'}</LabelPart>}
          </StatefulPressable>
        )
      })}
    </RootPart>
  )
}
