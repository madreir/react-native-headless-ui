import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { FlatList, LayoutChangeEvent, ScrollView, ViewProps } from 'react-native'
import Animated, {
  cancelAnimation, ReduceMotion, useAnimatedRef, useAnimatedScrollHandler, useAnimatedStyle,
  useDerivedValue, useReducedMotion, useScrollOffset, useSharedValue, withRepeat, withSpring, withTiming,
} from 'react-native-reanimated'
import type { SharedValue } from 'react-native-reanimated'
import { runOnJS } from 'react-native-worklets'
import type { CarouselState } from '../carousel.js'
import type { PresenceProps } from '../presence.js'
import type { CollapsibleHeaderProps } from '../collapsible-header.js'
import type { PressFeedbackProps } from '../press-feedback.js'
import { Pressable } from '../pressable.js'
import { Skeleton } from '../skeleton.js'
import type { SkeletonProps } from '../skeleton.js'
import { isDisabled } from './state.js'
import { useAnimatedState, useAnimatedStyle as usePartStyle } from '../reanimated.js'
import { useTabIndicatorLayout } from '../tabs.js'
import { clamp, mod } from './geometry.js'
import { createPart } from './parts.js'

const ParallaxPart = createPart('ReanimatedMotion.parallax', 'View', Animated.View, true)
const PresencePart = createPart('ReanimatedMotion.presence', 'View', Animated.View, true)
const IndicatorPart = createPart('ReanimatedMotion.indicator', 'View', Animated.View, true)

export function useReanimatedScrollProgress(horizontal = false) {
  const offset = useSharedValue(0)
  const content = useSharedValue(0)
  const viewport = useSharedValue(0)
  const onScroll = useAnimatedScrollHandler((event) => {
    'worklet'
    offset.set(horizontal ? event.contentOffset.x : event.contentOffset.y)
  }, [horizontal])
  const progress = useDerivedValue(() => {
    'worklet'
    const distance = content.get() - viewport.get()
    return distance > 0 ? clamp(offset.get() / distance, 0, 1) : 0
  })
  return {
    offset, progress,
    scrollProps: {
      onScroll,
      scrollEventThrottle: 16,
      onLayout: ({ nativeEvent: { layout } }: LayoutChangeEvent) => viewport.set(horizontal ? layout.width : layout.height),
      onContentSizeChange: (width: number, height: number) => content.set(horizontal ? width : height),
    },
  }
}

export function useReanimatedCarousel<Item>(initialIndex = 0) {
  const animation = useAnimatedState<CarouselState>({ index: initialIndex, count: 0, interacting: false, stride: 0, loop: false })
  const { state } = animation
  const scrollRef = useAnimatedRef<FlatList<Item>>()
  const [attached, setAttached] = useState(false)
  const initialOffset = useSharedValue(Number.NaN)
  const offset = useScrollOffset(attached ? scrollRef : null, initialOffset)
  const progress = useDerivedValue(() => {
    'worklet'
    const { index, stride, loop, count } = state.get()
    const distance = offset.get()
    if (!stride || !Number.isFinite(distance)) return index
    const slides = distance / stride
    return loop && count ? mod(slides, count) : clamp(slides, 0, Math.max(0, count - 1))
  })

  // Give FlatList a regular ref callback while retaining the UI-thread scroll observer.
  const attach = useCallback((instance: FlatList<Item> | null) => {
    if (!instance) initialOffset.set(Number.NaN)
    scrollRef(instance)
    setAttached(Boolean(instance))
  }, [initialOffset, scrollRef])
  return { animation, scrollRef: attach, progress }
}

export interface ReanimatedParallaxProps extends ViewProps {
  progress: SharedValue<number>
  distance?: number
  horizontal?: boolean
}

export function ReanimatedParallax({ progress, distance = 40, horizontal = false, style, ...props }: ReanimatedParallaxProps) {
  const reduced = useReducedMotion()
  const motion = useAnimatedStyle(() => {
    'worklet'
    const distanceMoved = reduced ? 0 : clamp(progress.get(), 0, 1) * distance
    return { transform: horizontal ? [{ translateX: distanceMoved }] : [{ translateY: distanceMoved }] }
  })
  return <ParallaxPart {...props} style={[style, motion]} />
}

export interface ReanimatedPresenceProps extends PresenceProps {
  progress?: SharedValue<number>
}

export function ReanimatedPresence({
  visible, duration = 220, fromOpacity = 0, fromTranslateY = 0, fromScale = 1, animateOnMount = true,
  progress: outsideProgress, style, ...props
}: ReanimatedPresenceProps) {
  const [mounted, setMounted] = useState(visible)
  const initial = useRef(visible && !animateOnMount ? 1 : 0).current
  const internal = useSharedValue(initial)
  const progress = outsideProgress ?? internal
  const previousProgress = useRef<SharedValue<number> | null>(null)
  const revision = useRef(0)
  const finish = useCallback((expected: number) => {
    if (revision.current === expected) setMounted(false)
  }, [])

  useLayoutEffect(() => {
    if (previousProgress.current !== progress) {
      progress.set(visible && !animateOnMount ? 1 : 0)
      previousProgress.current = progress
    }
    if (visible && !mounted) {
      setMounted(true)
      return
    }
    if (!mounted) return
    const expected = ++revision.current
    progress.set(withTiming(visible ? 1 : 0, { duration, reduceMotion: ReduceMotion.System }, (finished) => {
      'worklet'
      if (finished && !visible) runOnJS(finish)(expected)
    }))
    return () => {
      revision.current += 1
      cancelAnimation(progress)
    }
  }, [animateOnMount, duration, finish, mounted, progress, visible])

  const motion = useAnimatedStyle(() => {
    'worklet'
    const open = progress.get()
    const closed = 1 - open
    return {
      opacity: fromOpacity + (1 - fromOpacity) * open,
      transform: [{ translateY: fromTranslateY * closed }, { scale: fromScale + (1 - fromScale) * open }],
    }
  })

  if (!mounted) return null
  return (
    <PresencePart
      {...props}
      pointerEvents={visible ? props.pointerEvents : 'none'}
      accessibilityElementsHidden={!visible}
      importantForAccessibility={visible ? props.importantForAccessibility : 'no-hide-descendants'}
      style={[style, motion]}
    />
  )
}

export interface ReanimatedTabIndicatorProps extends ViewProps {
  animatedX?: SharedValue<number>
  animatedWidth?: SharedValue<number>
}

const indicatorSpring = { damping: 28, stiffness: 280, reduceMotion: ReduceMotion.System }

export function ReanimatedTabIndicator({ animatedX, animatedWidth, style, ...props }: ReanimatedTabIndicatorProps) {
  const layout = useTabIndicatorLayout()
  const internalX = useSharedValue(0)
  const internalWidth = useSharedValue(0)
  const x = animatedX ?? internalX
  const width = animatedWidth ?? internalWidth
  const last = useRef<{ x: SharedValue<number>; width: SharedValue<number> } | null>(null)

  useLayoutEffect(() => {
    if (!layout) return
    const animate = last.current?.x === x && last.current?.width === width
    last.current = { x, width }
    x.set(animate ? withSpring(layout.x, indicatorSpring) : layout.x)
    width.set(animate ? withSpring(layout.width, indicatorSpring) : layout.width)
    return () => { cancelAnimation(x); cancelAnimation(width) }
  }, [layout, width, x])

  const motion = useAnimatedStyle(() => {
    'worklet'
    return { width: width.get(), transform: [{ translateX: x.get() }] }
  })
  return (
    <IndicatorPart
      {...props}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[{ position: 'absolute', bottom: 0, left: 0, height: 2 }, style, { opacity: layout ? 1 : 0 }, motion]}
    />
  )
}

const Feedback = createPart('PressFeedback.root', 'View', Animated.View, true)
const Placeholder = createPart('Skeleton.placeholder', 'View', Animated.View, true)
const Container = createPart('CollapsibleHeader.root', 'View', Animated.View, true)
const Header = createPart('CollapsibleHeader.header', 'View', Animated.View, true)
const Scroll = createPart('CollapsibleHeader.scroll', 'ScrollView', Animated.ScrollView, true)

export function ReanimatedPressFeedback({
  pressedScale = 0.96, animatedStyle, onPressIn, onPressOut, ...props
}: PressFeedbackProps) {
  const scale = useSharedValue(1)
  const reduced = useReducedMotion()
  const disabled = isDisabled(props)
  useLayoutEffect(() => {
    if (disabled || reduced) scale.set(1)
    return () => cancelAnimation(scale)
  }, [scale, disabled, reduced])
  const transform = useAnimatedStyle(() => {
    'worklet'
    return { transform: [{ scale: scale.get() }] }
  })
  return (
    <Feedback style={[animatedStyle, transform]}>
      <Pressable part="PressFeedback.button" {...props}
        onPressIn={(event) => {
          if (!disabled && !reduced) scale.set(withSpring(pressedScale, indicatorSpring))
          onPressIn?.(event)
        }}
        onPressOut={(event) => {
          if (!reduced) scale.set(withSpring(1, indicatorSpring))
          onPressOut?.(event)
        }}
      />
    </Feedback>
  )
}

export function useReanimatedHold() {
  const progress = useSharedValue(0)
  const reduced = useReducedMotion()
  const motion = useMemo(() => ({
    start(duration: number) {
      progress.set(0)
      if (!reduced) progress.set(withTiming(1, { duration, reduceMotion: ReduceMotion.System }))
    },
    reset() { cancelAnimation(progress); progress.set(0) },
    confirm() { progress.set(1) },
  }), [progress, reduced])
  return { progress, motion }
}

export function ReanimatedSkeleton({
  loading = true, duration = 800, minOpacity = 0.45, placeholderStyle, ...props
}: Omit<SkeletonProps, 'placeholderHost'>) {
  const opacity = useSharedValue(1)
  const reduced = useReducedMotion()
  useLayoutEffect(() => {
    opacity.set(1)
    if (!loading || reduced || !(duration > 0)) return
    opacity.set(withRepeat(withTiming(clamp(minOpacity, 0, 1), { duration }), -1, true, undefined, ReduceMotion.System))
    return () => cancelAnimation(opacity)
  }, [loading, reduced, duration, minOpacity, opacity])
  const pulse = usePartStyle(() => {
    'worklet'
    return { opacity: opacity.get() }
  })
  return <Skeleton {...props} loading={loading} placeholderHost={Placeholder} placeholderStyle={[placeholderStyle, pulse]} />
}

export interface ReanimatedCollapsibleHeaderProps extends Omit<CollapsibleHeaderProps, 'renderHeader'> {
  renderHeader: (state: { offset: SharedValue<number>; progress: SharedValue<number> }) => React.ReactNode
}

export function ReanimatedCollapsibleHeader({
  ref, height, collapsedHeight = 0, containerStyle, headerStyle, renderHeader, contentContainerStyle, children, ...props
}: ReanimatedCollapsibleHeaderProps) {
  const expanded = Math.max(0, height)
  const distance = expanded - clamp(collapsedHeight, 0, expanded)
  const scrollRef = useAnimatedRef<ScrollView>()
  const [attached, setAttached] = useState(false)
  const attach = useCallback((instance: React.ComponentRef<typeof ScrollView> | null) => {
    scrollRef(instance)
    setAttached(Boolean(instance))
    if (typeof ref === 'function') {
      const cleanup = ref(instance)
      if (typeof cleanup === 'function') return () => {
        scrollRef(null)
        setAttached(false)
        cleanup()
      }
    } else if (ref) ref.current = instance
  }, [ref, scrollRef])
  const initialOffset = useSharedValue(0)
  const offset = useScrollOffset(attached ? scrollRef : null, initialOffset)
  const progress = useDerivedValue(() => {
    'worklet'
    return distance ? clamp(offset.get() / distance, 0, 1) : 0
  })
  const motion = useAnimatedStyle(() => {
    'worklet'
    return { transform: [{ translateY: -progress.get() * distance }] }
  })
  return (
    <Container style={[{ flex: 1, overflow: 'hidden' }, containerStyle]}>
      <Scroll ref={attach} scrollEventThrottle={16} {...props} horizontal={false}
        contentContainerStyle={[contentContainerStyle, { paddingTop: expanded }]}>
        {children}
      </Scroll>
      <Header pointerEvents="box-none" style={[
        { position: 'absolute', top: 0, left: 0, right: 0 }, headerStyle, { height: expanded }, motion,
      ]}>{renderHeader({ offset, progress })}</Header>
    </Container>
  )
}
