import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Animated, I18nManager, Modal, PanResponder, StyleSheet, useWindowDimensions, View } from 'react-native'
import type { StyleProp, ViewStyle } from 'react-native'
import { Pressable } from './pressable.js'
import { useControllableState } from './internal/state.js'
import { useNativeDriver, useSystemReducedMotion } from './internal/motion.js'
import { clamp } from './internal/geometry.js'
import { createPart } from './internal/parts.js'

const RootPart = createPart('Drawer.root', 'View', View)

export interface DrawerProps {
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  side?: 'start' | 'end'
  width?: number | `${number}%`
  duration?: number
  dismissible?: boolean
  swipeToClose?: boolean
  style?: StyleProp<ViewStyle>
  backdropStyle?: StyleProp<ViewStyle>
  accessibilityLabel?: string
  children?: ReactNode | ((controls: { close: () => void }) => ReactNode)
}

export function Drawer({
  open, defaultOpen = false, onOpenChange, side = 'start', width = '80%', duration = 240,
  dismissible = true, swipeToClose = true, style, backdropStyle, accessibilityLabel, children,
}: DrawerProps) {
  const [visible, setVisible] = useControllableState(open, defaultOpen, onOpenChange)
  const [mounted, setMounted] = useState(visible)
  const reduced = useSystemReducedMotion()
  const progress = useRef(new Animated.Value(0)).current
  const screen = useWindowDimensions().width
  const size = clamp(typeof width === 'number' ? width : screen * parseFloat(width) / 100, 1, screen)
  const direction = (side === 'start') === I18nManager.isRTL ? 1 : -1
  const close = () => setVisible(false)
  const dismiss = () => { if (dismissible) close() }
  const animate = useCallback((show: boolean) => {
    const motion = Animated.timing(progress, {
      toValue: show ? 1 : 0, duration: reduced ? 0 : duration, useNativeDriver, isInteraction: false,
    })
    motion.start(({ finished }) => { if (finished && !show) setMounted(false) })
    return motion
  }, [progress, reduced, duration])

  useEffect(() => {
    if (visible && !mounted) {
      setMounted(true)
      return
    }
    if (!mounted) return
    const transition = animate(visible)
    return () => transition.stop()
  }, [visible, mounted, animate])

  const canSwipe = visible && dismissible && swipeToClose
  const pan = useMemo(() => {
    let dragging = false
    const horizontal = (dx: number, dy: number) =>
      dx * direction > 8 && Math.abs(dx) > Math.abs(dy) * 1.5
    const restore = () => {
      // The owner may decline a controlled dismissal.
      if (dragging) animate(true)
      dragging = false
    }
    return PanResponder.create({
      // Children get first refusal. Without a responder here Modal claims
      // touches on empty space and the panel never sees their movement.
      onStartShouldSetPanResponder: () => canSwipe,
      onMoveShouldSetPanResponder: (_, { dx, dy }) => canSwipe && horizontal(dx, dy),
      onShouldBlockNativeResponder: () => false,
      onPanResponderMove: (_, { dx, dy }) => {
        if (!canSwipe || (!dragging && !horizontal(dx, dy))) return
        dragging = true
        progress.setValue(clamp(1 - dx * direction / size, 0, 1))
      },
      onPanResponderRelease: (_, { dx, vx }) => {
        if (dragging && (dx * direction > size / 3 || vx * direction > 0.6)) setVisible(false)
        restore()
      },
      onPanResponderTerminate: restore,
    })
  }, [animate, canSwipe, direction, progress, setVisible, size])

  if (!mounted) return null
  return (
    <Modal visible transparent onRequestClose={dismiss}>
      <RootPart style={{ flex: 1, alignItems: side === 'start' ? 'flex-start' : 'flex-end' }}>
        <Animated.View style={[StyleSheet.absoluteFill, backdropStyle, { opacity: progress }]}>
          <Pressable part="Drawer.dismiss" accessible={false} importantForAccessibility="no" style={StyleSheet.absoluteFill} onPress={dismiss} />
        </Animated.View>
        <Animated.View
          {...pan.panHandlers}
          accessibilityViewIsModal accessibilityLabel={accessibilityLabel}
          onAccessibilityEscape={dismiss}
          style={[
            { flex: 1 }, style, { width: size, transform: [{
              translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [direction * size, 0] }),
            }] },
          ]}
        >
          {typeof children === 'function' ? children({ close }) : children}
        </Animated.View>
      </RootPart>
    </Modal>
  )
}
