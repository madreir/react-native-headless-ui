import { useEffect } from 'react'
import { I18nManager, StyleSheet, View } from 'react-native'
import type { StyleProp, ViewProps, ViewStyle } from 'react-native'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated'
import { runOnJS } from 'react-native-worklets'
import { clamp, quantize } from './internal/geometry.js'
import { useControllableState } from './internal/state.js'

export interface SliderProps extends ViewProps {
  value?: number
  defaultValue?: number
  min?: number
  max?: number
  step?: number
  disabled?: boolean
  onValueChange?: (value: number) => void
  trackStyle?: StyleProp<ViewStyle>
  fillStyle?: StyleProp<ViewStyle>
  thumbStyle?: StyleProp<ViewStyle>
}

const actions = [{ name: 'increment' }, { name: 'decrement' }]

export function Slider({
  value, defaultValue, min = 0, max = 100, step = 1, disabled = false, onValueChange,
  trackStyle, fillStyle, thumbStyle, style, onLayout, accessibilityState, children, ...props
}: SliderProps) {
  const low = Math.min(min, max)
  const high = Math.max(min, max)
  const [current, commit] = useControllableState(value, defaultValue ?? low, onValueChange)
  const selected = quantize(current, low, high, step)
  const range = high - low
  const rtl = I18nManager.isRTL
  const position = useSharedValue(range ? (selected - low) / range : 0)
  const width = useSharedValue(0)

  useEffect(() => {
    position.set(range ? (selected - low) / range : 0)
  }, [position, range, selected])

  const update = (x: number) => {
    'worklet'
    const track = width.get()
    if (!track || !range) return selected
    const fraction = clamp(x / track, 0, 1)
    const next = quantize(low + (rtl ? 1 - fraction : fraction) * range, low, high, step)
    position.set((next - low) / range)
    return next
  }
  const end = (x: number) => {
    'worklet'
    const next = update(x)
    runOnJS(commit)(next)
    if (value !== undefined) position.set(range ? (selected - low) / range : 0)
  }

  const pan = Gesture.Pan().enabled(!disabled).activeOffsetX([-4, 4]).failOffsetY([-8, 8])
    .onStart((event) => { 'worklet'; update(event.x) })
    .onUpdate((event) => { 'worklet'; update(event.x) })
    .onEnd((event) => { 'worklet'; end(event.x) })
    .onFinalize((_event, success) => {
      'worklet'
      if (!success) position.set(range ? (selected - low) / range : 0)
    })
  const tap = Gesture.Tap().enabled(!disabled)
    .onEnd((event, success) => { 'worklet'; if (success) end(event.x) })
  const thumbMotion = useAnimatedStyle(() => {
    'worklet'
    const fraction = rtl ? 1 - position.get() : position.get()
    return { transform: [{ translateX: width.get() * fraction }] }
  })
  const fillMotion = useAnimatedStyle(() => {
    'worklet'
    return { transform: [{ scaleX: position.get() }] }
  })

  return (
    <GestureDetector gesture={Gesture.Exclusive(pan, tap)} touchAction="pan-y">
      <View
        {...props}
        collapsable={false}
        style={[styles.root, style]}
        accessibilityRole="adjustable"
        accessibilityState={{ ...accessibilityState, disabled }}
        aria-valuemin={low}
        aria-valuemax={high}
        aria-valuenow={selected}
        accessibilityActions={actions}
        onAccessibilityAction={({ nativeEvent: { actionName } }) => {
          if (disabled) return
          const increment = step > 0 ? step : range / 100
          if (actionName === 'increment') commit(quantize(selected + increment, low, high, step))
          if (actionName === 'decrement') commit(quantize(selected - increment, low, high, step))
        }}
        onLayout={(event) => {
          width.set(event.nativeEvent.layout.width)
          onLayout?.(event)
        }}
      >
        <View pointerEvents="none" style={[styles.track, trackStyle]}>
          <Animated.View style={[styles.fill, { transformOrigin: rtl ? 'right center' : 'left center' }, fillStyle, fillMotion]} />
        </View>
        <Animated.View pointerEvents="none" style={[styles.thumb, thumbMotion]}>
          <View style={thumbStyle} />
        </Animated.View>
        {children}
      </View>
    </GestureDetector>
  )
}

const styles = StyleSheet.create({
  root: { minHeight: 32, justifyContent: 'center' },
  track: { height: 4 },
  fill: { ...StyleSheet.absoluteFill },
  thumb: { position: 'absolute', left: 0 },
})
