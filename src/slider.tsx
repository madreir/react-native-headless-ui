import { useEffect } from 'react'
import { I18nManager, StyleSheet } from 'react-native'
import type { StyleProp, ViewProps, ViewStyle } from 'react-native'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated'
import type { SharedValue } from 'react-native-reanimated'
import { runOnJS } from 'react-native-worklets'
import { clamp, quantize, numberBounds, stepValue } from './internal/geometry.js'
import { isDisabled, useControllableState } from './internal/state.js'
import { useAnimationState } from './internal/animation.js'
import type { StateAnimation } from './internal/animation.js'
import { createPart } from './internal/parts.js'

const RootPart = createPart('Slider.root', 'View', Animated.View, true)
const TrackPart = createPart('Slider.track', 'View', Animated.View, true)
const FillPart = createPart('Slider.fill', 'View', Animated.View, true)
const HandlePart = createPart('Slider.handle', 'View', Animated.View, true)
const ThumbPart = createPart('Slider.thumb', 'View', Animated.View, true)

export interface SliderState {
  value: number
  min: number
  max: number
  disabled: boolean
}

export interface SliderProps extends ViewProps {
  animation?: StateAnimation<SliderState>
  animatedPosition?: SharedValue<number>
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
  value, defaultValue, min = 0, max = 100, step = 1, disabled, onValueChange,
  trackStyle, fillStyle, thumbStyle, style, onLayout, children, animation, animatedPosition, ...props
}: SliderProps) {
  const { low, high } = numberBounds(min, max)
  const [current, commit] = useControllableState(value, defaultValue ?? low, onValueChange)
  const selected = quantize(Number.isFinite(current) ? current : low, low, high, step)
  const range = high - low
  const rtl = I18nManager.isRTL
  const locked = (disabled ?? isDisabled(props)) || !range
  const internalPosition = useSharedValue(range ? (selected - low) / range : 0)
  const position = animatedPosition ?? internalPosition
  const width = useSharedValue(0)
  useAnimationState(animation, { value: selected, min: low, max: high, disabled: locked })

  useEffect(() => {
    position.set(range ? (selected - low) / range : 0)
  }, [position, range, selected, low, locked])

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

  const pan = Gesture.Pan().enabled(!locked).activeOffsetX([-4, 4]).failOffsetY([-8, 8])
    .onStart((event) => { 'worklet'; update(event.x) })
    .onUpdate((event) => { 'worklet'; update(event.x) })
    .onEnd((event, success) => { 'worklet'; if (success) end(event.x) })
    .onFinalize((_event, success) => {
      'worklet'
      if (!success) position.set(range ? (selected - low) / range : 0)
    })
  const tap = Gesture.Tap().enabled(!locked)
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
      <RootPart
        accessible
        {...props}
        collapsable={false}
        style={[styles.root, style]}
        accessibilityRole="adjustable"
        accessibilityState={{ ...props.accessibilityState, disabled: locked }}
        aria-valuemin={low}
        aria-valuemax={high}
        aria-valuenow={selected}
        accessibilityActions={locked ? [] : actions}
        onAccessibilityAction={(event) => {
          if (locked) return
          const action = event.nativeEvent.actionName
          if (action === 'increment' && selected < high) commit(stepValue(selected, 1, low, high, step))
          if (action === 'decrement' && selected > low) commit(stepValue(selected, -1, low, high, step))
          props.onAccessibilityAction?.(event)
        }}
        onLayout={(event) => {
          width.set(event.nativeEvent.layout.width)
          onLayout?.(event)
        }}
      >
        <TrackPart pointerEvents="none" style={[styles.track, trackStyle]}>
          <FillPart style={[styles.fill, { transformOrigin: rtl ? 'right center' : 'left center' }, fillStyle, fillMotion]} />
        </TrackPart>
        <HandlePart pointerEvents="none" style={[styles.thumb, thumbMotion]}>
          <ThumbPart style={thumbStyle} />
        </HandlePart>
        {children}
      </RootPart>
    </GestureDetector>
  )
}

const styles = StyleSheet.create({
  root: { minHeight: 32, justifyContent: 'center', direction: 'ltr' },
  track: { height: 4 },
  fill: { ...StyleSheet.absoluteFill },
  thumb: { position: 'absolute', start: 0 },
})
