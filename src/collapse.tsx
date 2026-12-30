import { useEffect } from 'react'
import { StyleSheet } from 'react-native'
import type { LayoutChangeEvent, StyleProp, ViewProps, ViewStyle } from 'react-native'
import Animated, { ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated'
import type { SharedValue } from 'react-native-reanimated'
import { useAnimationState } from './internal/animation.js'
import type { StateAnimation } from './internal/animation.js'
import { createPart } from './internal/parts.js'

const RootPart = createPart('Collapse.root', 'View', Animated.View, true)
const ContentPart = createPart('Collapse.content', 'View', Animated.View, true)

export interface CollapseProps extends ViewProps {
  animation?: StateAnimation<{ open: boolean }>
  animatedHeight?: SharedValue<number>
  open: boolean
  duration?: number
  contentStyle?: StyleProp<ViewStyle>
  onContentLayout?: (event: LayoutChangeEvent) => void
}

export function Collapse({ open, duration = 240, contentStyle, onContentLayout, children, style, animation, animatedHeight, ...props }: CollapseProps) {
  const internalHeight = useSharedValue(0)
  const height = animatedHeight ?? internalHeight
  const measured = useSharedValue(0)
  const isOpen = useSharedValue(open)
  const ready = useSharedValue(false)
  useAnimationState(animation, { open })
  const animated = useAnimatedStyle(() => {
    'worklet'
    return { height: height.get() }
  })

  useEffect(() => {
    isOpen.set(open)
    height.set(withTiming(open ? measured.get() : 0, { duration, reduceMotion: ReduceMotion.System }))
  }, [open, duration, height, isOpen, measured])

  return (
    <RootPart
      {...props}
      style={[style, styles.clip, animated]}
      pointerEvents={open ? 'auto' : 'none'}
      accessibilityElementsHidden={!open}
      importantForAccessibility={open ? 'auto' : 'no-hide-descendants'}
    >
      <ContentPart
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
      </ContentPart>
    </RootPart>
  )
}

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
  content: { position: 'absolute', top: 0, left: 0, right: 0 },
})
