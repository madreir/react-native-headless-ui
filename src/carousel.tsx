import { useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react'
import type { ReactNode, Ref } from 'react'
import { Animated, FlatList, Platform, StyleSheet, View } from 'react-native'
import type {
  FlatListProps, LayoutChangeEvent, NativeScrollEvent, NativeSyntheticEvent, StyleProp, ViewStyle,
} from 'react-native'
import { clamp, mod } from './internal/geometry.js'
import { useNativeDriver, useSystemReducedMotion } from './internal/motion.js'
import { useAnimationState } from './internal/animation.js'
import type { StateAnimation } from './internal/animation.js'
import { createPart } from './internal/parts.js'

const RootPart = createPart('Carousel.root', 'View', View)
const ViewportPart = createPart('Carousel.viewport', 'View', View)
const GapPart = createPart('Carousel.gap', 'View', View)
const ItemPart = createPart('Carousel.item', 'View', View)
const PaginationPart = createPart('Carousel.pagination', 'View', View)

export interface CarouselHandle {
  scrollToIndex: (index: number, animated?: boolean) => void
  next: (animated?: boolean) => void
  previous: (animated?: boolean) => void
}

export interface CarouselState {
  index: number
  count: number
  interacting: boolean
  stride: number
  loop: boolean
}

export interface CarouselProps<Item> {
  testID?: string
  ref?: Ref<CarouselHandle>
  scrollRef?: Ref<FlatList<Item>>
  animation?: StateAnimation<CarouselState>
  data: readonly Item[]
  renderItem: (info: { item: Item; index: number; active: boolean }) => ReactNode
  keyExtractor?: (item: Item, index: number) => string
  initialIndex?: number
  onIndexChange?: (index: number) => void
  itemWidth?: number
  gap?: number
  loop?: boolean
  autoPlayInterval?: number
  style?: StyleProp<ViewStyle>
  itemStyle?: StyleProp<ViewStyle>
  accessibilityLabel?: string
  renderPagination?: (info: {
    index: number
    count: number
    progress: Animated.AnimatedInterpolation<number>
    scrollToIndex: CarouselHandle['scrollToIndex']
  }) => ReactNode
}

const AnimatedList = Animated.createAnimatedComponent(FlatList) as unknown as
  <Item>(props: FlatListProps<Item> & { ref?: Ref<FlatList<Item>> }) => ReactNode

const carouselActions = [{ name: 'increment' }, { name: 'decrement' }]

export function Carousel<Item>({
  ref, scrollRef, animation, data, renderItem, keyExtractor, initialIndex = 0, onIndexChange, itemWidth, gap = 0,
  loop = false, autoPlayInterval, testID, style, itemStyle, accessibilityLabel, renderPagination,
}: CarouselProps<Item>) {
  const [width, setWidth] = useState(0)
  const [index, setIndex] = useState(() => clamp(Math.trunc(initialIndex) || 0, 0, Math.max(0, data.length - 1)))
  const [interacting, setInteracting] = useState(false)
  const list = useRef<FlatList<Item>>(null)
  const setList = useCallback((instance: FlatList<Item> | null) => {
    list.current = instance
    if (typeof scrollRef === 'function') {
      const cleanup = scrollRef(instance)
      if (cleanup) return () => { list.current = null; cleanup() }
    } else if (scrollRef) scrollRef.current = instance
  }, [scrollRef])
  const active = useRef(index)
  const rawIndex = useRef(index)
  const offset = useRef(new Animated.Value(0)).current
  const reduced = useSystemReducedMotion()
  const count = data.length
  const circular = loop && count > 1
  const effectiveGap = Number.isFinite(gap) ? Math.max(0, gap) : 0
  const cardWidth = Math.max(1, Math.min(itemWidth != null && Number.isFinite(itemWidth) ? itemWidth : width, width || 1))
  const stride = cardWidth + effectiveGap
  const padding = Math.max(0, (width - cardWidth) / 2)
  const entries = useMemo(() => circular ? [...data, ...data, ...data] : data, [circular, data])
  const firstSection = circular ? count : 0
  const settleTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const leadingIndex = count ? Math.min(index, count - 1) : 0
  useAnimationState(animation, { index: leadingIndex, count, interacting, stride: width ? stride : 0, loop: circular })
  const Part = animation?.hosts.View ?? View
  const onChange = useRef(onIndexChange)
  onChange.current = onIndexChange

  const updateIndex = useCallback((next: number) => {
    if (active.current === next) return
    active.current = next
    setIndex(next)
    onChange.current?.(next)
  }, [])

  const settle = useCallback((position: number) => {
    if (!count) return
    const last = (circular ? 3 : 1) * count - 1
    const physical = clamp(Math.round(position / stride), 0, last)
    const logical = mod(physical, count)
    const central = firstSection + logical
    rawIndex.current = physical
    if (circular && physical !== central) {
      rawIndex.current = central
      list.current?.scrollToOffset({ offset: central * stride, animated: false })
      offset.setValue(central * stride)
    }
    setInteracting(false)
    updateIndex(logical)
  }, [circular, count, firstSection, offset, stride, updateIndex])

  useEffect(() => {
    clearTimeout(settleTimer.current)
    setInteracting(false)
    if (!width || !count) return
    const next = clamp(active.current, 0, count - 1)
    const physical = firstSection + next
    rawIndex.current = physical
    list.current?.scrollToOffset({ offset: physical * stride, animated: false })
    offset.setValue(physical * stride)
    updateIndex(next)
  }, [count, firstSection, offset, stride, updateIndex, width])

  useEffect(() => () => clearTimeout(settleTimer.current), [])

  const scrollToIndex = useCallback((next: number, animated = true) => {
    if (!count || !width || !Number.isFinite(next)) return
    const logical = circular ? mod(Math.trunc(next), count) : clamp(Math.trunc(next), 0, count - 1)
    const central = firstSection + logical
    const candidates = circular ? [logical, central, central + count] : [central]
    const physical = candidates.reduce((nearest, candidate) =>
      Math.abs(rawIndex.current - candidate) < Math.abs(rawIndex.current - nearest) ? candidate : nearest, central)
    if (physical === rawIndex.current && logical === active.current) return
    clearTimeout(settleTimer.current)
    rawIndex.current = physical
    list.current?.scrollToOffset({ offset: physical * stride, animated: animated && !reduced })
    updateIndex(logical)
    if (!animated || reduced) {
      settle(physical * stride)
    } else {
      settleTimer.current = setTimeout(() => settle(physical * stride), 650)
    }
  }, [circular, count, firstSection, reduced, settle, stride, updateIndex, width])

  const next = useCallback((animated?: boolean) => scrollToIndex(active.current + 1, animated), [scrollToIndex])
  const previous = useCallback((animated?: boolean) => scrollToIndex(active.current - 1, animated), [scrollToIndex])
  useImperativeHandle(ref, () => ({ scrollToIndex, next, previous }), [scrollToIndex, next, previous])

  useEffect(() => {
    if (!autoPlayInterval || !Number.isFinite(autoPlayInterval) || reduced || interacting || count < 2 || !width) return
    const timer = setTimeout(() => {
      if (active.current === count - 1 && !circular) scrollToIndex(0)
      else next()
    }, Math.max(250, autoPlayInterval))
    return () => clearTimeout(timer)
  }, [autoPlayInterval, circular, count, index, interacting, next, reduced, scrollToIndex, width])

  const onScroll = useMemo(() => Animated.event(
    [{ nativeEvent: { contentOffset: { x: offset } } }],
    {
      useNativeDriver,
      listener: Platform.OS === 'web' ? (event: NativeSyntheticEvent<NativeScrollEvent>) => {
        const remaining = event.nativeEvent.contentOffset.x
        clearTimeout(settleTimer.current)
        settleTimer.current = setTimeout(() => settle(remaining), 130)
      } : undefined,
    },
  ), [offset, settle])

  const progress = useMemo(() => {
    const range = { inputRange: [0, stride], outputRange: [0, 1] }
    return circular ? Animated.modulo(offset, stride * count).interpolate(range) : offset.interpolate(range)
  }, [circular, count, offset, stride])

  const handleLayout = (event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width)
  const webScroller = Platform.OS === 'web' ? {
    scrollSnapType: 'x mandatory',
    scrollPaddingInline: padding,
  } as ViewStyle : null
  const webItem = Platform.OS === 'web' ? { scrollSnapAlign: 'start' } as ViewStyle : null

  return (
    <RootPart host={Part} testID={testID} style={style} onLayout={handleLayout}>
      <ViewportPart
        accessibilityLabel={accessibilityLabel}
        accessibilityRole={accessibilityLabel ? 'adjustable' : undefined}
        accessibilityValue={accessibilityLabel && count ? { min: 1, max: count, now: leadingIndex + 1 } : undefined}
        accessibilityActions={accessibilityLabel ? carouselActions : undefined}
        onAccessibilityAction={({ nativeEvent: { actionName } }) => {
          if (actionName === 'increment') next()
          if (actionName === 'decrement') previous()
        }}
      >
        {width > 0 && count > 0 ? (
          <AnimatedList
            ref={setList}
            horizontal
            style={webScroller}
            data={entries}
            initialScrollIndex={firstSection + leadingIndex}
            getItemLayout={(_, itemIndex) => ({ length: cardWidth, offset: itemIndex * stride, index: itemIndex })}
            contentContainerStyle={{ paddingHorizontal: padding }}
            ItemSeparatorComponent={effectiveGap ? () => <GapPart style={{ width: effectiveGap }} /> : undefined}
            keyExtractor={(item, physical) => {
              const logical = mod(physical, count)
              return Math.floor(physical / count) + ':' + (keyExtractor?.(item, logical) ?? logical)
            }}
            renderItem={({ item, index: physical }) => {
              const logical = mod(physical, count)
              return (
                <ItemPart host={Part} style={[itemStyle, webItem, { width: cardWidth }]}>
                  {renderItem({ item, index: logical, active: physical === firstSection + leadingIndex })}
                </ItemPart>
              )
            }}
            showsHorizontalScrollIndicator={false}
            snapToInterval={stride}
            decelerationRate="fast"
            onScroll={onScroll}
            scrollEventThrottle={16}
            onScrollBeginDrag={() => { clearTimeout(settleTimer.current); setInteracting(true) }}
            onScrollEndDrag={({ nativeEvent }) => {
              if (Platform.OS === 'web') return
              const target = nativeEvent.targetContentOffset?.x ?? nativeEvent.contentOffset.x
              clearTimeout(settleTimer.current)
              settleTimer.current = setTimeout(() => settle(target), 150)
            }}
            onMomentumScrollBegin={() => clearTimeout(settleTimer.current)}
            onMomentumScrollEnd={({ nativeEvent }) => {
              clearTimeout(settleTimer.current)
              settle(nativeEvent.contentOffset.x)
            }}
          />
        ) : null}
      </ViewportPart>
      <PaginationPart style={styles.pagination}>
        {renderPagination?.({ index: leadingIndex, count, progress, scrollToIndex })}
      </PaginationPart>
    </RootPart>
  )
}

const styles = StyleSheet.create({ pagination: { alignSelf: 'stretch' } })
