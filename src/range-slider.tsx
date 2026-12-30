import { useEffect } from 'react'
import { I18nManager, StyleSheet } from 'react-native'
import type { StyleProp, ViewProps, ViewStyle } from 'react-native'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated'
import type { SharedValue } from 'react-native-reanimated'
import { runOnJS } from 'react-native-worklets'
import { clamp, numberBounds, stepValue } from './internal/geometry.js'
import { constrainThumb, nearestThumb, normalizeRange } from './internal/range.js'
import type { Range, Thumb } from './internal/range.js'
import { isDisabled, useControllableState } from './internal/state.js'
import { createPart } from './internal/parts.js'

const HandlePart = createPart('RangeSlider.handle', 'View', Animated.View, true)
const ThumbPart = createPart('RangeSlider.thumb', 'View', Animated.View, true)
const RootPart = createPart('RangeSlider.root', 'View', Animated.View, true)
const TrackPart = createPart('RangeSlider.track', 'View', Animated.View, true)
const FillPart = createPart('RangeSlider.fill', 'View', Animated.View, true)

export type RangeValue = Range
export interface RangeSliderProps extends Omit<ViewProps, 'children'> {
  value?: Range
  defaultValue?: Range
  onValueChange?: (value: Range) => void
  min?: number
  max?: number
  step?: number
  minDistance?: number
  disabled?: boolean
  thumbLabels?: readonly [string, string]
  formatValue?: (value: number, index: Thumb) => string
  animatedValue?: SharedValue<Range>
  trackStyle?: StyleProp<ViewStyle>
  fillStyle?: StyleProp<ViewStyle>
  thumbStyle?: StyleProp<ViewStyle> | ((index: Thumb) => StyleProp<ViewStyle>)
}

const actions = [{ name: 'increment' }, { name: 'decrement' }]
const target = 44

export function RangeSlider({
  value, defaultValue, onValueChange, min = 0, max = 100, step = 1, minDistance = 0, disabled,
  thumbLabels = ['Minimum', 'Maximum'], formatValue, animatedValue, trackStyle, fillStyle, thumbStyle,
  style, onLayout, ...props
}: RangeSliderProps) {
  const { low, high } = numberBounds(min, max)
  const span = high - low
  const gap = Number.isFinite(minDistance) ? clamp(minDistance, 0, span) : 0
  const locked = (disabled ?? isDisabled(props)) || !span || gap === span
  const controlled = value !== undefined
  const [raw, setValue] = useControllableState(value, defaultValue ?? [low, high], onValueChange)
  const [lower, upper] = normalizeRange(raw, low, high, step, gap)
  const pair = useSharedValue<Range>([lower, upper])
  const live = animatedValue ?? pair
  const width = useSharedValue(0)
  const active = useSharedValue<Thumb>(0)
  const rtl = I18nManager.isRTL

  useEffect(() => { live.set([lower, upper]) }, [live, lower, upper, locked])
  const commit = (next: Range) => {
    if (!locked && (next[0] !== lower || next[1] !== upper)) setValue(next)
  }
  const point = (x: number) => {
    'worklet'
    const fraction = clamp(x / Math.max(1, width.get()), 0, 1)
    return low + (rtl ? 1 - fraction : fraction) * span
  }
  const update = (x: number) => {
    'worklet'
    const index = active.get()
    const next = constrainThumb(index, point(x), index === 0 ? upper : lower, low, high, step, gap)
    live.set(index === 0 ? [next, upper] : [lower, next])
  }
  const finish = (x: number) => {
    'worklet'
    if (width.get() <= 0) return
    update(x)
    runOnJS(commit)(live.get())
    if (controlled) live.set([lower, upper])
  }
  const pan = Gesture.Pan().enabled(!locked).activeOffsetX([-4, 4]).failOffsetY([-10, 10])
    .onStart((event) => {
      'worklet'
      const direction = rtl ? -event.translationX : event.translationX
      active.set(nearestThumb(point(event.x - event.translationX), [lower, upper], direction))
      update(event.x)
    })
    .onUpdate((event) => { 'worklet'; update(event.x) })
    .onEnd((event, success) => { 'worklet'; if (success) finish(event.x) })
    .onFinalize((_, success) => { 'worklet'; if (!success) live.set([lower, upper]) })
  const tap = Gesture.Tap().enabled(!locked).onEnd((event, success) => {
    'worklet'
    if (!success) return
    active.set(nearestThumb(point(event.x), [lower, upper]))
    finish(event.x)
  })

  const fraction = (value: number) => {
    'worklet'
    const position = span ? (value - low) / span : 0
    return rtl ? 1 - position : position
  }
  // Read shared values directly in each mapper so it subscribes to both
  // the first layout and later UI-thread updates without a React render.
  const firstMotion = useAnimatedStyle(() => {
    'worklet'
    return { transform: [{ translateX: width.get() * fraction(live.get()[0]) }] }
  })
  const secondMotion = useAnimatedStyle(() => {
    'worklet'
    return { transform: [{ translateX: width.get() * fraction(live.get()[1]) }] }
  })
  const fill = useAnimatedStyle(() => {
    'worklet'
    const [a, b] = live.get()
    const size = width.get()
    const left = size * fraction(a)
    const right = size * fraction(b)
    return { start: Math.min(left, right), width: Math.abs(right - left) }
  })

  const thumb = (index: Thumb) => {
    const current = index === 0 ? lower : upper
    const other = index === 0 ? upper : lower
    return (
      <HandlePart
        accessible accessibilityRole="adjustable" accessibilityLabel={thumbLabels[index]}
        accessibilityState={{ disabled: locked }}
        accessibilityValue={{
          min: index === 0 ? low : lower + gap, max: index === 0 ? upper - gap : high, now: current,
          text: formatValue?.(current, index),
        }}
        accessibilityActions={locked ? [] : actions}
        onAccessibilityAction={({ nativeEvent: { actionName } }) => {
          if (locked || (actionName !== 'increment' && actionName !== 'decrement')) return
          const candidate = stepValue(current, actionName === 'increment' ? 1 : -1, low, high, step)
          const next = constrainThumb(index, candidate, other, low, high, step, gap)
          commit(index === 0 ? [next, upper] : [lower, next])
        }}
        style={[styles.thumb, index === 0 ? firstMotion : secondMotion]}
      >
        <ThumbPart style={typeof thumbStyle === 'function' ? thumbStyle(index) : thumbStyle} />
      </HandlePart>
    )
  }
  return (
    <GestureDetector gesture={Gesture.Exclusive(pan, tap)}>
      <RootPart
        {...props} collapsable={false} style={[styles.root, style]}
        onLayout={(event) => { width.set(event.nativeEvent.layout.width); onLayout?.(event) }}
      >
        <TrackPart pointerEvents="none" style={[styles.track, trackStyle]}>
          <FillPart style={[styles.fill, fillStyle, fill]} />
        </TrackPart>
        {thumb(0)}
        {thumb(1)}
      </RootPart>
    </GestureDetector>
  )
}

const styles = StyleSheet.create({
  root: { minHeight: 44, justifyContent: 'center', direction: 'ltr' },
  track: { height: 4 },
  fill: { position: 'absolute', top: 0, bottom: 0 },
  // Keep the adjustable accessibility element centered on the measured
  // value even when the caller uses a tiny or invisible visual thumb.
  thumb: {
    position: 'absolute', start: -target / 2, width: target, height: target,
    justifyContent: 'center', alignItems: 'center',
  },
})
