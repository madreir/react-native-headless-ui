import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { I18nManager, Modal, StyleSheet, useWindowDimensions } from 'react-native'
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler'
import Animated, { cancelAnimation, ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated'
import type { SharedValue } from 'react-native-reanimated'
import { runOnJS } from 'react-native-worklets'
import type { DrawerProps } from './drawer.js'
import { clamp } from './internal/geometry.js'
import { createPart } from './internal/parts.js'
import { useControllableState } from './internal/state.js'
import { Pressable } from './pressable.js'

const Root = createPart('Drawer.root', 'View', Animated.View, true)
const Backdrop = createPart('Drawer.backdrop', 'View', Animated.View, true)
const Panel = createPart('Drawer.panel', 'View', Animated.View, true)

export interface ReanimatedDrawerProps extends DrawerProps {
  progress?: SharedValue<number>
}

export function ReanimatedDrawer({
  open, defaultOpen = false, onOpenChange, side = 'start', width = '80%', duration = 240,
  dismissible = true, swipeToClose = true, style, backdropStyle, accessibilityLabel, children, progress: external,
}: ReanimatedDrawerProps) {
  const [visible, setVisible] = useControllableState(open, defaultOpen, onOpenChange)
  const [mounted, setMounted] = useState(visible)
  const revision = useRef(0)
  const screen = useWindowDimensions().width
  const requested = typeof width === 'number' ? width : screen * parseFloat(width) / 100
  const size = clamp(Number.isFinite(requested) ? requested : screen * 0.8, 1, Math.max(1, screen))
  const direction = (side === 'start') === I18nManager.isRTL ? 1 : -1
  const internal = useSharedValue(0)
  const progress = external ?? internal
  const start = useSharedValue(0)
  const canSwipe = visible && dismissible && swipeToClose
  const close = useCallback(() => setVisible(false), [setVisible])
  const dismiss = () => { if (visible && dismissible) close() }
  const finish = useCallback((expected: number) => {
    if (revision.current === expected) setMounted(false)
  }, [])

  useLayoutEffect(() => {
    if (visible && !mounted) {
      setMounted(true)
      return
    }
    if (!mounted) {
      progress.set(0)
      return
    }
    const expected = ++revision.current
    progress.set(withTiming(visible ? 1 : 0, { duration, reduceMotion: ReduceMotion.System }, (finished) => {
      'worklet'
      if (finished && !visible) runOnJS(finish)(expected)
    }))
    return () => {
      revision.current++
      cancelAnimation(progress)
    }
  }, [visible, mounted, progress, duration, finish])

  const pan = Gesture.Pan().enabled(canSwipe).activeOffsetX(direction * 8).failOffsetY([-16, 16])
    .onStart(() => {
      'worklet'
      cancelAnimation(progress)
      start.set(progress.get())
    })
    .onUpdate(({ translationX }) => {
      'worklet'
      progress.set(clamp(start.get() - direction * translationX / size, 0, 1))
    })
    .onEnd(({ translationX, velocityX }, success) => {
      'worklet'
      // Restore first. Only the owner's accepted value can start an exit.
      progress.set(withTiming(1, { duration, reduceMotion: ReduceMotion.System }))
      if (success && (direction * translationX > size / 3 || direction * velocityX > 600)) runOnJS(close)()
    })
  const panel = useAnimatedStyle(() => {
    'worklet'
    return { transform: [{ translateX: direction * size * (1 - progress.get()) }] }
  })
  const dim = useAnimatedStyle(() => {
    'worklet'
    return { opacity: progress.get() }
  })

  if (!mounted) return null
  return (
    <Modal visible transparent onRequestClose={dismiss}>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <Root pointerEvents={visible ? 'auto' : 'none'} accessibilityElementsHidden={!visible}
          importantForAccessibility={visible ? 'auto' : 'no-hide-descendants'}
          style={{ flex: 1, alignItems: side === 'start' ? 'flex-start' : 'flex-end' }}>
          <Backdrop style={[StyleSheet.absoluteFill, backdropStyle, dim]}>
            <Pressable part="Drawer.dismiss" accessible={false} importantForAccessibility="no"
              style={StyleSheet.absoluteFill} onPress={dismiss} />
          </Backdrop>
          <GestureDetector gesture={pan}>
            <Panel collapsable={false} accessibilityViewIsModal accessibilityLabel={accessibilityLabel}
              onAccessibilityEscape={dismiss} style={[{ flex: 1 }, style, { width: size }, panel]}>
              {typeof children === 'function' ? children({ close }) : children}
            </Panel>
          </GestureDetector>
        </Root>
      </GestureHandlerRootView>
    </Modal>
  )
}
