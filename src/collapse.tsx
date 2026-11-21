import { useEffect } from 'react'
import { StyleSheet, View } from 'react-native'
import type { LayoutChangeEvent, StyleProp, ViewProps, ViewStyle } from 'react-native'
import Animated, { ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated'

export interface CollapseProps extends ViewProps {
  open: boolean
  duration?: number
  contentStyle?: StyleProp<ViewStyle>
  onContentLayout?: (event: LayoutChangeEvent) => void
}

export function Collapse({ open, duration = 240, contentStyle, onContentLayout, children, style, ...props }: CollapseProps) {
  const height = useSharedValue(0)
  const measured = useSharedValue(0)
  const isOpen = useSharedValue(open)
  const ready = useSharedValue(false)
  const animated = useAnimatedStyle(() => {
    'worklet'
    return { height: height.get() }
  })

  useEffect(() => {
    isOpen.set(open)
    height.set(withTiming(open ? measured.get() : 0, { duration, reduceMotion: ReduceMotion.System }))
  }, [open, duration, height, isOpen, measured])

  return (
    <Animated.View
      {...props}
      style={[style, styles.clip, animated]}
      pointerEvents={open ? 'auto' : 'none'}
      accessibilityElementsHidden={!open}
      importantForAccessibility={open ? 'auto' : 'no-hide-descendants'}
    >
      <View
        style={[styles.content, contentStyle]}
        onLayout={(event) => {
          const next = event.nativeEvent.layout.height
          measured.set(next)
          if (isOpen.get()) {
            height.set(ready.get() ? withTiming(next, { duration, reduceMotion: ReduceMotion.System }) : next)
          }
          ready.set(true)
          onContentLayout?.(event)
        }}
      >
        {children}
      </View>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
  content: { position: 'absolute', top: 0, left: 0, right: 0 },
})
