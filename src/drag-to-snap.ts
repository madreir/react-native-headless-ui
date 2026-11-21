import { useEffect } from 'react'
import { Gesture } from 'react-native-gesture-handler'
import {
  cancelAnimation, ReduceMotion, useAnimatedStyle, useSharedValue, withSpring,
} from 'react-native-reanimated'
import { runOnJS } from 'react-native-worklets'
import { clamp, nearestPoint } from './internal/geometry.js'

export interface DragToSnapOptions {
  points: readonly number[]
  axis?: 'x' | 'y'
  initialPoint?: number
  disabled?: boolean
  onSnap?: (position: number) => void
}

export function useDragToSnap({
  points, axis = 'x', initialPoint = points[0] ?? 0, disabled = false, onSnap,
}: DragToSnapOptions) {
  const stops = [...new Set(points.filter(Number.isFinite))].sort((a, b) => a - b)
  const first = stops[0] ?? 0
  const last = stops.at(-1) ?? 0
  const position = useSharedValue(nearestPoint(stops, initialPoint))
  const start = useSharedValue(initialPoint)
  const horizontal = axis === 'x'

  useEffect(() => {
    if (disabled) cancelAnimation(position)
  }, [disabled, position])

  const snapTo = (next: number, animated = true) => {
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
  const gesture = Gesture.Pan().enabled(!disabled && stops.length > 0)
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

  const animatedStyle = useAnimatedStyle(() => {
    'worklet'
    return { transform: horizontal ? [{ translateX: position.get() }] : [{ translateY: position.get() }] }
  })
  return { gesture, animatedStyle, position, snapTo }
}

