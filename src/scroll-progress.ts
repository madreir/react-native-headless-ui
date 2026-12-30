import { useMemo, useRef, useState } from 'react'
import { Animated } from 'react-native'
import type { LayoutChangeEvent, ScrollViewProps } from 'react-native'
import { useNativeDriver } from './internal/motion.js'

export interface ScrollProgressResult {
  offset: Animated.Value
  progress: Animated.AnimatedInterpolation<number>
  scrollProps: Required<Pick<ScrollViewProps, 'onScroll' | 'scrollEventThrottle' | 'onLayout' | 'onContentSizeChange'>>
}

export function useScrollProgress(horizontal = false): ScrollProgressResult {
  const offset = useRef(new Animated.Value(0)).current
  const [extent, setExtent] = useState(0)
  const [viewport, setViewport] = useState(0)
  const distance = Math.max(0, extent - viewport)

  const onScroll = useMemo(() => Animated.event(
    [{ nativeEvent: { contentOffset: horizontal ? { x: offset } : { y: offset } } }],
    { useNativeDriver },
  ), [horizontal, offset])

  const progress = useMemo(() => offset.interpolate({
    inputRange: [0, distance || 1], outputRange: [0, distance > 0 ? 1 : 0], extrapolate: 'clamp',
  }), [distance, offset])

  return {
    offset,
    progress,
    scrollProps: {
      onScroll,
      scrollEventThrottle: 16,
      onLayout: (event: LayoutChangeEvent) => {
        const { width, height } = event.nativeEvent.layout
        setViewport(horizontal ? width : height)
      },
      onContentSizeChange: (width: number, height: number) => setExtent(horizontal ? width : height),
    },
  }
}
