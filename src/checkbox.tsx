import type { ReactNode } from 'react'
import type { StyleProp, ViewStyle } from 'react-native'
import { Pressable } from './pressable.js'
import type { PressableProps, PressState } from './pressable.js'
import { useControllableState } from './internal/state.js'

export type Checked = boolean | 'mixed'
export type CheckboxState = PressState & { checked: Checked }

export interface CheckboxProps extends Omit<PressableProps, 'children' | 'style'> {
  checked?: Checked
  defaultChecked?: Checked
  onCheckedChange?: (checked: Checked) => void
  children?: ReactNode | ((state: CheckboxState) => ReactNode)
  style?: StyleProp<ViewStyle> | ((state: CheckboxState) => StyleProp<ViewStyle>)
}

export function Checkbox({
  checked, defaultChecked = false, onCheckedChange, children, style, disabled,
  onPress, accessibilityState, ...props
}: CheckboxProps) {
  const [selected, setSelected] = useControllableState(checked, defaultChecked, onCheckedChange)
  return (
    <Pressable
      {...props}
      disabled={disabled}
      accessibilityRole="checkbox"
      accessibilityState={{ ...accessibilityState, checked: selected, disabled }}
      onPress={(event) => { setSelected(selected !== true); onPress?.(event) }}
      style={(state) => typeof style === 'function' ? style({ ...state, checked: selected }) : style}
    >
      {(state) => typeof children === 'function' ? children({ ...state, checked: selected }) : children}
    </Pressable>
  )
}
