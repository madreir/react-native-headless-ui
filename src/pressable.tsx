import { useLayoutEffect, useState } from 'react'
import type { ComponentProps, ReactNode } from 'react'
import { Platform, Pressable as NativePressable } from 'react-native'
import type { PressableProps as NativeProps, StyleProp, ViewStyle } from 'react-native'
import type { AnimatedHosts, StateAnimation } from './internal/animation.js'
import { useAnimationState } from './internal/animation.js'
import { PressableContext, usePressablePart } from './internal/parts.js'
import type { PartNames } from './internal/part-names.js'
import { stateLabel } from './internal/state.js'

export interface PressState {
  pressed: boolean
  focused: boolean
  hovered: boolean
  disabled: boolean
}

export interface PressableProps<State extends PressState = PressState> extends Omit<NativeProps, 'children' | 'style'> {
  ref?: ComponentProps<typeof NativePressable>['ref']
  part?: PartNames['Pressable']
  animation?: StateAnimation<State>
  animatedHost?: AnimatedHosts['Pressable']
  children?: ReactNode | ((state: State) => ReactNode)
  style?: StyleProp<ViewStyle> | ((state: State) => StyleProp<ViewStyle>)
}

export function Pressable(props: PressableProps) {
  return <StatefulPressable {...props} getState={(state) => state} />
}

export function StatefulPressable<State extends PressState>({
  part = 'Pressable.root', animation, animatedHost, getState, children, style, disabled: disabledProp, onFocus, onBlur, onHoverIn, onHoverOut, onPressIn, onPressOut,
  accessibilityRole = 'button', accessibilityState, ...props
}: PressableProps<State> & { getState: (state: PressState) => State }) {
  const disabled = disabledProp ?? props['aria-disabled'] ?? accessibilityState?.disabled ?? false
  const [focused, setFocused] = useState(false)
  const [hovered, setHovered] = useState(false)
  const [pressed, setPressed] = useState(false)
  const slot = usePressablePart(part)
  const Root = slot.component ?? animation?.hosts.Pressable ?? animatedHost ?? slot.animated
  const resolveStyle = (value: State) => {
    const base = typeof style === 'function' ? style(value) : style
    return slot.style == null ? base : [base, slot.style]
  }
  useLayoutEffect(() => {
    if (disabled || !Root) setPressed(false)
  }, [disabled, Root])
  const state = getState({ pressed: pressed && !disabled, focused, hovered, disabled })
  const nativeState = (nativePressed: boolean) => getState({ pressed: nativePressed && !disabled, focused, hovered, disabled })
  useAnimationState(animation, state)

  const webState = Platform.OS === 'web' ? {
    'aria-busy': accessibilityState?.busy,
    'aria-checked': accessibilityState?.checked,
    'aria-expanded': accessibilityState?.expanded,
    'aria-selected': accessibilityState?.selected,
  } : {}

  const nativeProps: ComponentProps<typeof NativePressable> = {
    ...webState, ...props, accessibilityState, disabled, accessibilityRole,
    accessibilityLabel: stateLabel(Platform.OS, accessibilityState?.busy, props.accessibilityLabel),
    onFocus: (event) => { setFocused(true); onFocus?.(event) },
    onBlur: (event) => { setFocused(false); onBlur?.(event) },
    onHoverIn: (event) => { setHovered(true); onHoverIn?.(event) },
    onHoverOut: (event) => { setHovered(false); onHoverOut?.(event) },
    onPressIn: (event) => { if (Root) setPressed(true); onPressIn?.(event) },
    onPressOut: (event) => { if (Root) setPressed(false); onPressOut?.(event) },
  }

  function scoped<Content extends ReactNode>(content: Content, value: State) {
    return slot.scoped ? <PressableContext.Provider value={value}>{content}</PressableContext.Provider> : content
  }
  if (Root) {
    return scoped(
      <Root {...nativeProps} style={resolveStyle(state)}>
        {typeof children === 'function' ? children(state) : children}
      </Root>, state,
    )
  }

  return (
    <NativePressable {...nativeProps} style={({ pressed }) => resolveStyle(nativeState(pressed))}>
      {({ pressed }) => {
        const value = nativeState(pressed)
        return scoped(typeof children === 'function' ? children(value) : children, value)
      }}
    </NativePressable>
  )
}
