import { useState } from 'react'
import type { ReactNode } from 'react'
import { Platform, Pressable as NativePressable } from 'react-native'
import type { PressableProps as NativeProps, StyleProp, ViewStyle } from 'react-native'

export interface PressState {
  pressed: boolean
  focused: boolean
  hovered: boolean
  disabled: boolean
}

export interface PressableProps extends Omit<NativeProps, 'children' | 'style'> {
  children?: ReactNode | ((state: PressState) => ReactNode)
  style?: StyleProp<ViewStyle> | ((state: PressState) => StyleProp<ViewStyle>)
}

export function Pressable({
  children, style, disabled = false, onFocus, onBlur, onHoverIn, onHoverOut,
  accessibilityRole = 'button', accessibilityState, ...props
}: PressableProps) {
  const [focused, setFocused] = useState(false)
  const [hovered, setHovered] = useState(false)
  const getState = (pressed: boolean): PressState => ({ pressed, focused, hovered, disabled })

  const webState = Platform.OS === 'web' ? {
    'aria-busy': accessibilityState?.busy,
    'aria-checked': accessibilityState?.checked,
    'aria-expanded': accessibilityState?.expanded,
    'aria-selected': accessibilityState?.selected,
  } : {}

  return (
    <NativePressable
      {...webState}
      {...props}
      accessibilityState={accessibilityState}
      disabled={disabled}
      accessibilityRole={accessibilityRole}
      onFocus={(event) => { setFocused(true); onFocus?.(event) }}
      onBlur={(event) => { setFocused(false); onBlur?.(event) }}
      onHoverIn={(event) => { setHovered(true); onHoverIn?.(event) }}
      onHoverOut={(event) => { setHovered(false); onHoverOut?.(event) }}
      style={({ pressed }) => typeof style === 'function' ? style(getState(pressed)) : style}
    >
      {({ pressed }) => typeof children === 'function' ? children(getState(pressed)) : children}
    </NativePressable>
  )
}
