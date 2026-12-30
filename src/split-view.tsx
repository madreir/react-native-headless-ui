import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { I18nManager, View } from 'react-native'
import type { StyleProp, ViewProps, ViewStyle } from 'react-native'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated'
import { runOnJS } from 'react-native-worklets'
import { clamp } from './internal/geometry.js'
import { splitBounds } from './internal/drag.js'
import { useControllableState } from './internal/state.js'
import { createPart } from './internal/parts.js'

const RootPart = createPart('SplitView.root', 'View', View)
const FirstPart = createPart('SplitView.first', 'View', Animated.View, true)
const HandlePart = createPart('SplitView.handle', 'View', View)
const SecondPart = createPart('SplitView.second', 'View', View)

export interface SplitViewProps extends Omit<ViewProps, 'children'> {
  first: ReactNode
  second: ReactNode
  value?: number
  defaultValue?: number
  onValueChange?: (fraction: number) => void
  minFirst?: number
  minSecond?: number
  vertical?: boolean
  disabled?: boolean
  handleSize?: number
  handleLabel?: string
  handleStyle?: StyleProp<ViewStyle>
  renderHandle?: (state: { fraction: number; disabled: boolean }) => ReactNode
}

export function SplitView({
  first, second, value, defaultValue = 0.5, onValueChange, minFirst = 0, minSecond = 0,
  vertical = false, disabled, handleSize = 32, handleLabel = 'Resize panes', handleStyle, renderHandle,
  style, onLayout, ...props
}: SplitViewProps) {
  const [size, setSize] = useState(0)
  const [raw, setFraction] = useControllableState(value, defaultValue, onValueChange)
  const handle = Number.isFinite(handleSize) ? Math.max(1, handleSize) : 32
  const extent = Math.max(0, size - handle)
  const { min, max } = splitBounds(extent, minFirst, minSecond)
  const fraction = clamp(Number.isFinite(raw) ? raw : 0.5, min, max)
  const locked = Boolean(disabled || !extent || min === max)
  const live = useSharedValue(fraction)
  const direction = !vertical && I18nManager.isRTL ? -1 : 1
  const controlled = value !== undefined
  useEffect(() => { live.set(fraction) }, [live, fraction, extent, locked])
  const pan = Gesture.Pan().enabled(!locked).minDistance(2)
    .onUpdate((event) => {
      'worklet'
      const distance = vertical ? event.translationY : event.translationX * direction
      live.set(clamp(fraction + distance / extent, min, max))
    })
    .onFinalize((_, success) => {
      'worklet'
      if (success) runOnJS(setFraction)(live.get())
      if (!success || controlled) live.set(fraction)
    })
  const panel = useAnimatedStyle(() => {
    'worklet'
    return vertical ? { height: extent * live.get() } : { width: extent * live.get() }
  })
  return (
    <RootPart
      {...props} style={[{ flexDirection: vertical ? 'column' : 'row' }, style]}
      onLayout={(event) => {
        const { width, height } = event.nativeEvent.layout
        setSize(vertical ? height : width)
        onLayout?.(event)
      }}
    >
      <FirstPart style={[{ overflow: 'hidden' }, panel]}>{first}</FirstPart>
      <GestureDetector gesture={pan}>
        <HandlePart
          collapsable={false} accessible accessibilityRole="adjustable" accessibilityLabel={handleLabel}
          accessibilityState={{ disabled: locked }}
          accessibilityValue={{ min: Math.round(min * 100), max: Math.round(max * 100), now: Math.round(fraction * 100) }}
          accessibilityActions={locked ? [] : [{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={({ nativeEvent: { actionName } }) => {
            if (locked) return
            if (actionName === 'increment') setFraction(clamp(fraction + 0.05, min, max))
            if (actionName === 'decrement') setFraction(clamp(fraction - 0.05, min, max))
          }}
          style={[handleStyle, vertical ? { height: handle } : { width: handle }]}
        >{renderHandle?.({ fraction, disabled: locked })}</HandlePart>
      </GestureDetector>
      <SecondPart style={{ flex: 1, overflow: 'hidden' }}>{second}</SecondPart>
    </RootPart>
  )
}
