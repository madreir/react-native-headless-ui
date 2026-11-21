import type { ReactNode } from 'react'
import { View } from 'react-native'
import type { StyleProp, ViewStyle } from 'react-native'
import { Pressable } from './pressable.js'
import type { PressableProps, PressState } from './pressable.js'
import { useControllableState } from './internal/state.js'

export type SwitchState = PressState & { checked: boolean }
type PartStyle = StyleProp<ViewStyle> | ((state: SwitchState) => StyleProp<ViewStyle>)

export interface SwitchProps extends Omit<PressableProps, 'children' | 'style'> {
  checked?: boolean
  defaultChecked?: boolean
  onCheckedChange?: (checked: boolean) => void
  style?: PartStyle
  trackStyle?: PartStyle
  thumbStyle?: PartStyle
  children?: ReactNode | ((state: SwitchState) => ReactNode)
}

export function Switch({
  checked, defaultChecked = false, onCheckedChange, disabled, style, trackStyle,
  thumbStyle, children, onPress, accessibilityState, ...props
}: SwitchProps) {
  const [selected, setSelected] = useControllableState(checked, defaultChecked, onCheckedChange)

  return (
    <Pressable
      {...props}
      disabled={disabled}
      accessibilityRole="switch"
      accessibilityState={{ ...accessibilityState, checked: selected, disabled }}
      style={(state) => typeof style === 'function' ? style({ ...state, checked: selected }) : style}
      onPress={(event) => { setSelected(!selected); onPress?.(event) }}
    >
      {(pressState) => {
        const state = { ...pressState, checked: selected }
        return (
          <>
            <View pointerEvents="none" style={typeof trackStyle === 'function' ? trackStyle(state) : trackStyle}>
              <View style={typeof thumbStyle === 'function' ? thumbStyle(state) : thumbStyle} />
            </View>
            {typeof children === 'function' ? children(state) : children}
          </>
        )
      }}
    </Pressable>
  )
}
