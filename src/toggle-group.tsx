import { createContext, useContext } from 'react'
import type { ReactNode } from 'react'
import { Platform, View } from 'react-native'
import type { StyleProp, ViewProps, ViewStyle } from 'react-native'
import { useControllableState } from './internal/state.js'
import { Pressable } from './pressable.js'
import type { PressableProps, PressState } from './pressable.js'

const isWeb = Platform.OS === 'web'
const empty: readonly string[] = []
const ToggleGroupContext = createContext<{
  values: readonly string[]
  disabled: boolean
  toggle: (value: string) => void
} | null>(null)

export interface ToggleGroupProps extends ViewProps {
  value?: readonly string[]
  defaultValue?: readonly string[]
  onValueChange?: (value: readonly string[]) => void
  multiple?: boolean
  disabled?: boolean
}

export function ToggleGroup({
  value, defaultValue = empty, onValueChange, multiple = false, disabled = false, ...props
}: ToggleGroupProps) {
  const [current, setCurrent] = useControllableState(value, defaultValue, onValueChange)
  const values = multiple ? current : current.slice(0, 1)

  const toggle = (item: string) => {
    if (values.includes(item)) {
      setCurrent(values.filter((value) => value !== item))
    } else {
      setCurrent(multiple ? [...values, item] : [item])
    }
  }

  return (
    <ToggleGroupContext.Provider value={{ values, toggle, disabled }}>
      <View {...props} {...(isWeb ? { role: 'group', 'aria-disabled': disabled || undefined } : {})} />
    </ToggleGroupContext.Provider>
  )
}

export type ToggleGroupItemState = PressState & { selected: boolean }

export interface ToggleGroupItemProps extends Omit<PressableProps, 'children' | 'style'> {
  value: string
  children?: ReactNode | ((state: ToggleGroupItemState) => ReactNode)
  style?: StyleProp<ViewStyle> | ((state: ToggleGroupItemState) => StyleProp<ViewStyle>)
}

export function ToggleGroupItem({
  value, children, style, disabled, onPress, accessibilityState, ...props
}: ToggleGroupItemProps) {
  const group = useContext(ToggleGroupContext)
  if (!group) throw new Error('ToggleGroupItem must be inside ToggleGroup')
  const selected = group.values.includes(value)
  const unavailable = Boolean(disabled || group.disabled)

  return (
    <Pressable
      {...props}
      {...(isWeb ? { 'aria-pressed': selected } : {})}
      disabled={unavailable}
      accessibilityRole={isWeb ? 'button' : 'togglebutton'}
      accessibilityState={{ ...accessibilityState, checked: isWeb ? undefined : selected, disabled: unavailable }}
      onPress={(event) => { group.toggle(value); onPress?.(event) }}
      style={(state) => typeof style === 'function' ? style({ ...state, selected }) : style}
    >
      {(state) => typeof children === 'function' ? children({ ...state, selected }) : children}
    </Pressable>
  )
}
