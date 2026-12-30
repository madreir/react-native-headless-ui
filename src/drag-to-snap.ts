import { useEffect, useRef } from 'react'
import { Gesture } from 'react-native-gesture-handler'
import {
  cancelAnimation, ReduceMotion, useAnimatedStyle, useSharedValue, withSpring,
} from 'react-native-reanimated'
import type { SharedValue } from 'react-native-reanimated'
import { runOnJS } from 'react-native-worklets'
import { clamp, nearestPoint } from './internal/geometry.js'

export interface DragToSnapOptions {
  points: readonly number[]
  axis?: 'x' | 'y'
  initialPoint?: number
  disabled?: boolean
  onSnap?: (position: number) => void
}

type DragStyle = {
  transform: { translateX: number }[] | { translateY: number }[]
}

// Bind to the installed peer's public API. The inferred declaration would
// name internal gesture and style types that changed between 4.x releases.
export interface DragToSnapResult {
  gesture: ReturnType<typeof Gesture.Pan>
  animatedStyle: ReturnType<typeof useAnimatedStyle<DragStyle>>
  position: SharedValue<number>
  snapTo: (next: number, animated?: boolean) => void
}

export function useDragToSnap({
  points, axis = 'x', initialPoint = points[0] ?? 0, disabled = false, onSnap,
}: DragToSnapOptions): DragToSnapResult {
  const stops = [...new Set(points.filter(Number.isFinite))].sort((a, b) => a - b)
  const first = stops[0] ?? 0
  const last = stops.at(-1) ?? 0
  const initial = nearestPoint(stops, Number.isFinite(initialPoint) ? initialPoint : first)
  const position = useSharedValue(initial)
  const start = useSharedValue(initial)
  const previous = useRef(stops)
  const horizontal = axis === 'x'

  useEffect(() => {
    const changed = previous.current.length !== stops.length || stops.some((point, i) => point !== previous.current[i])
    previous.current = stops
    if (disabled || changed) {
      cancelAnimation(position)
      position.set(stops.length ? nearestPoint(stops, position.get()) : 0)
    }
  }, [disabled, position, stops])

  const snapTo = (next: number, animated = true) => {
    if (!stops.length || !Number.isFinite(next)) return
    const target = nearestPoint(stops, next)
    position.set(animated ? withSpring(target, { overshootClamping: true, reduceMotion: ReduceMotion.System }) : target)
    onSnap?.(target)
  }
  const settle = (velocity: number) => {
    'worklet'
    const target = nearestPoint(stops, position.get() + velocity * 0.18)
    position.set(withSpring(target, { velocity, overshootClamping: true, reduceMotion: ReduceMotion.System }))
    if (onSnap) runOnJS(onSnap)(target)
  }
  const gesture = Gesture.Pan().enabled(!disabled && stops.length > 1)
    .onStart(() => {
      'worklet'
      cancelAnimation(position)
      start.set(position.get())
    })
    .onUpdate((event) => {
      'worklet'
      position.set(clamp(start.get() + (horizontal ? event.translationX : event.translationY), first, last))
    })
    .onEnd((event, success) => {
      'worklet'
      settle(success ? (horizontal ? event.velocityX : event.velocityY) : 0)
    })

  const animatedStyle = useAnimatedStyle<DragStyle>(() => {
    'worklet'
    return { transform: horizontal ? [{ translateX: position.get() }] : [{ translateY: position.get() }] }
  })
  return { gesture, animatedStyle, position, snapTo }
}

