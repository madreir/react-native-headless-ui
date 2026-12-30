import { useContext, useMemo } from 'react'
import type { ComponentRef, ReactNode, Ref } from 'react'
import { FlatList, ScrollView, SectionList, TextInput, View } from 'react-native'
import type { FlatListProps, ScrollViewProps, SectionListProps, ViewProps } from 'react-native'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import Animated, { useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated'
import type { AnimatedProps } from 'react-native-reanimated'
import { runOnJS } from 'react-native-worklets'
import { SheetContext } from './sheet-context.js'
import { createPart } from './parts.js'

const ViewPart = createPart('BottomSheet.view', 'View', View)

const AnimatedFlatList = Animated.createAnimatedComponent(FlatList) as unknown as
  <Item>(props: AnimatedProps<FlatListProps<Item>> & { ref?: Ref<FlatList<Item>> }) => ReactNode
const AnimatedSectionList = Animated.createAnimatedComponent(SectionList) as unknown as
  <Item, Section>(props: AnimatedProps<SectionListProps<Item, Section>> & { ref?: Ref<SectionList<Item, Section>> }) => ReactNode

function useScrollable({ onScroll, onContentSizeChange, scrollEnabled }: ScrollViewProps) {
  const sheet = useContext(SheetContext)
  const fallback = useSharedValue(0)
  const offset = sheet?.scrollOffset ?? fallback
  const contentGesture = sheet?.contentGesture
  const scroll = useAnimatedScrollHandler({
    onScroll: (event) => {
      'worklet'
      offset.set(event.contentOffset.y)
      if (onScroll) runOnJS(onScroll)({ nativeEvent: event } as unknown as Parameters<typeof onScroll>[0])
    },
  })
  const gesture = useMemo(() => {
    const native = Gesture.Native()
    return contentGesture ? native.simultaneousWithExternalGesture(contentGesture) : native
  }, [contentGesture])

  return {
    gesture,
    props: {
      bounces: false,
      scrollEventThrottle: 16,
      scrollEnabled: scrollEnabled !== false && (sheet?.nativeScrollAllowed ?? true),
      onScroll: scroll,
      onContentSizeChange: (width: number, height: number) => {
        sheet?.setContentHeight(height)
        onContentSizeChange?.(width, height)
      },
    },
  }
}

export function BottomSheetView({ onLayout, ...props }: ViewProps) {
  const sheet = useContext(SheetContext)
  return (
    <ViewPart {...props} onLayout={(event) => {
      sheet?.setContentHeight(event.nativeEvent.layout.height)
      onLayout?.(event)
    }} />
  )
}

export function BottomSheetScrollView(props: ScrollViewProps & { ref?: Ref<ComponentRef<typeof ScrollView>> }) {
  const scrollable = useScrollable(props)
  return (
    <GestureDetector gesture={scrollable.gesture}>
      <Animated.ScrollView {...props} {...scrollable.props} />
    </GestureDetector>
  )
}

export function BottomSheetFlatList<Item>(props: FlatListProps<Item> & { ref?: Ref<FlatList<Item>> }) {
  const scrollable = useScrollable(props)
  return (
    <GestureDetector gesture={scrollable.gesture}>
      <AnimatedFlatList {...props} {...scrollable.props} />
    </GestureDetector>
  )
}

export function BottomSheetSectionList<Item, Section>(props: SectionListProps<Item, Section> & { ref?: Ref<SectionList<Item, Section>> }) {
  const scrollable = useScrollable(props)
  return (
    <GestureDetector gesture={scrollable.gesture}>
      <AnimatedSectionList {...props} {...scrollable.props} />
    </GestureDetector>
  )
}

export const BottomSheetTextInput: React.ComponentType<React.ComponentProps<typeof TextInput>> =
  createPart('BottomSheet.input', 'TextInput', TextInput)
