import { useCallback, useEffect, useImperativeHandle, useState } from 'react'
import type { Ref } from 'react'
import { View } from 'react-native'
import type { StyleProp, ViewProps, ViewStyle } from 'react-native'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import Animated, { ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated'
import { runOnJS } from 'react-native-worklets'
import { clamp } from './internal/geometry.js'
import { zoomLimit, zoomOffset } from './internal/drag.js'
import { createPart } from './internal/parts.js'

const RootPart = createPart('ZoomView.root', 'View', View)
const ContentPart = createPart('ZoomView.content', 'View', Animated.View, true)

export interface ZoomHandle {
  reset: () => void
  zoomTo: (scale: number) => void
}
export interface ZoomViewProps extends ViewProps {
  ref?: Ref<ZoomHandle>
  maxScale?: number
  doubleTapScale?: number
  disabled?: boolean
  onScaleChange?: (scale: number) => void
  contentStyle?: StyleProp<ViewStyle>
}

const transition = { duration: 180, reduceMotion: ReduceMotion.System }
export function ZoomView({
  ref, maxScale = 4, doubleTapScale = 2, disabled = false, onScaleChange, style, contentStyle, children,
  accessibilityLabel, onAccessibilityAction, onLayout, ...props
}: ZoomViewProps) {
  const max = Number.isFinite(maxScale) ? Math.max(1, maxScale) : 4
  const width = useSharedValue(0)
  const height = useSharedValue(0)
  const scale = useSharedValue(1)
  const x = useSharedValue(0)
  const y = useSharedValue(0)
  const start = useSharedValue({ scale: 1, x: 0, y: 0, focalX: 0, focalY: 0 })
  const pinching = useSharedValue(false)
  const [committed, setCommitted] = useState(1)
  const publish = useCallback((next: number) => {
    setCommitted(next)
    if (committed !== next) onScaleChange?.(next)
  }, [committed, onScaleChange])

  const zoomTo = useCallback((target: number) => {
    if (!Number.isFinite(target)) return
    const next = disabled ? 1 : clamp(target, 1, max)
    scale.set(withTiming(next, transition))
    x.set(withTiming(0, transition))
    y.set(withTiming(0, transition))
    publish(next)
  }, [disabled, max, scale, x, y, publish])
  useImperativeHandle(ref, () => ({ reset: () => zoomTo(1), zoomTo }), [zoomTo])
  useEffect(() => {
    if (committed > max || (disabled && committed !== 1)) zoomTo(disabled ? 1 : max)
  }, [disabled, committed, max, zoomTo])

  const enabled = !disabled && max > 1
  const pinch = Gesture.Pinch().enabled(enabled)
    .onStart((event) => {
      'worklet'
      pinching.set(true)
      start.set({ scale: scale.get(), x: x.get(), y: y.get(), focalX: event.focalX, focalY: event.focalY })
    })
    .onUpdate((event) => {
      'worklet'
      const initial = start.get()
      const next = clamp(initial.scale * event.scale, 1, max)
      scale.set(next)
      x.set(zoomOffset(event.focalX, initial.focalX, width.get(), initial.x, initial.scale, next))
      y.set(zoomOffset(event.focalY, initial.focalY, height.get(), initial.y, initial.scale, next))
    })
    .onFinalize(() => {
      'worklet'
      if (!pinching.get()) return
      pinching.set(false)
      runOnJS(publish)(scale.get())
    })
  const pan = Gesture.Pan().enabled(enabled && committed > 1).maxPointers(1)
    .onChange((event) => {
      'worklet'
      if (pinching.get() || event.numberOfPointers > 1) return
      x.set(zoomLimit(x.get() + event.changeX, width.get(), scale.get()))
      y.set(zoomLimit(y.get() + event.changeY, height.get(), scale.get()))
    })
  const tap = Gesture.Tap().enabled(enabled && doubleTapScale > 1)
    .numberOfTaps(2).maxDelay(350).maxDuration(350).maxDistance(14)
    .onEnd((event, success) => {
      'worklet'
      if (!success) return
      const next = scale.get() > 1 ? 1 : Math.min(doubleTapScale, max)
      const dx = zoomOffset(event.x, event.x, width.get(), 0, 1, next)
      const dy = zoomOffset(event.y, event.y, height.get(), 0, 1, next)
      x.set(withTiming(next === 1 ? 0 : dx, transition))
      y.set(withTiming(next === 1 ? 0 : dy, transition))
      scale.set(withTiming(next, transition))
      runOnJS(publish)(next)
    })
  const motion = useAnimatedStyle(() => {
    'worklet'
    return { transform: [{ translateX: x.get() }, { translateY: y.get() }, { scale: scale.get() }] }
  })
  return (
    <GestureDetector gesture={Gesture.Simultaneous(pinch, pan, tap)}>
      <RootPart
        accessible={Boolean(accessibilityLabel)} accessibilityLabel={accessibilityLabel}
        accessibilityRole={accessibilityLabel ? 'adjustable' : undefined}
        accessibilityState={{ disabled }}
        accessibilityValue={accessibilityLabel ? { text: Math.round(committed * 100) + '%' } : undefined}
        accessibilityActions={accessibilityLabel && enabled ? [{ name: 'increment' }, { name: 'decrement' }] : undefined}
        onAccessibilityAction={(event) => {
          if (enabled && event.nativeEvent.actionName === 'increment') zoomTo(committed + 0.5)
          if (enabled && event.nativeEvent.actionName === 'decrement') zoomTo(committed - 0.5)
          onAccessibilityAction?.(event)
        }}
        {...props} collapsable={false} style={[{ overflow: 'hidden' }, style]}
        onLayout={(event) => {
          const layout = event.nativeEvent.layout
          width.set(layout.width)
          height.set(layout.height)
          x.set(zoomLimit(x.get(), layout.width, scale.get()))
          y.set(zoomLimit(y.get(), layout.height, scale.get()))
          onLayout?.(event)
        }}
      >
        <ContentPart style={[{ flex: 1 }, contentStyle, motion]}>{children}</ContentPart>
      </RootPart>
    </GestureDetector>
  )
}
