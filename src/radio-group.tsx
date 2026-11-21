import { createContext, useContext } from 'react'
import type { ReactNode } from 'react'
import { View } from 'react-native'
import type { StyleProp, ViewProps, ViewStyle } from 'react-native'
import { Pressable } from './pressable.js'
import type { PressableProps, PressState } from './pressable.js'
import { useControllableState } from './internal/state.js'

const RadioContext = createContext<{
  value: string | null
  disabled: boolean
  select: (value: string) => void
} | null>(null)

export interface RadioGroupProps extends ViewProps {
  value?: string | null
  defaultValue?: string | null
  disabled?: boolean
  onValueChange?: (value: string | null) => void
}

export function RadioGroup({
  value, defaultValue = null, disabled = false, onValueChange, ...props
}: RadioGroupProps) {
  const [selected, select] = useControllableState(value, defaultValue, onValueChange)
  return (
    <RadioContext.Provider value={{ value: selected, select, disabled }}>
      <View {...props} accessibilityRole="radiogroup" />
    </RadioContext.Provider>
  )
}

export type RadioState = PressState & { checked: boolean }

export interface RadioProps extends Omit<PressableProps, 'children' | 'style'> {
  value: string
  children?: ReactNode | ((state: RadioState) => ReactNode)
  style?: StyleProp<ViewStyle> | ((state: RadioState) => StyleProp<ViewStyle>)
}

export function Radio({ value, disabled, children, style, onPress, accessibilityState, ...props }: RadioProps) {
  const group = useContext(RadioContext)
  if (!group) throw new Error('Radio must be inside RadioGroup')
  const checked = group.value === value
  const unavailable = Boolean(disabled || group.disabled)

  return (
    <Pressable
      {...props}
      disabled={unavailable}
      accessibilityRole="radio"
      accessibilityState={{ ...accessibilityState, checked, disabled: unavailable }}
      style={(state) => typeof style === 'function' ? style({ ...state, checked }) : style}
      onPress={(event) => { group.select(value); onPress?.(event) }}
    >
      {(state) => typeof children === 'function' ? children({ ...state, checked }) : children}
    </Pressable>
  )
}
