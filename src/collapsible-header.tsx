import { useMemo, useRef } from 'react'
import type { ComponentRef, ReactNode, Ref } from 'react'
import { Animated, View } from 'react-native'
import type { ScrollView, ScrollViewProps, StyleProp, ViewStyle } from 'react-native'
import { useNativeDriver } from './internal/motion.js'
import { clamp } from './internal/geometry.js'
import { createPart } from './internal/parts.js'

const RootPart = createPart('CollapsibleHeader.root', 'View', View)

export interface CollapsibleHeaderState {
  offset: Animated.Value
  progress: Animated.AnimatedInterpolation<number>
}
export interface CollapsibleHeaderProps extends ScrollViewProps {
  ref?: Ref<ComponentRef<typeof ScrollView>>
  height: number
  collapsedHeight?: number
  containerStyle?: StyleProp<ViewStyle>
  headerStyle?: StyleProp<ViewStyle>
  renderHeader: (state: CollapsibleHeaderState) => ReactNode
}

export function CollapsibleHeader({
  ref, height, collapsedHeight = 0, containerStyle, headerStyle, renderHeader, contentContainerStyle, onScroll, children, ...props
}: CollapsibleHeaderProps) {
  const offset = useRef(new Animated.Value(0)).current
  const expanded = Math.max(0, height)
  const distance = expanded - clamp(collapsedHeight, 0, expanded)
  const progress = useMemo(() => offset.interpolate({
    inputRange: [0, distance || 1], outputRange: [0, distance ? 1 : 0], extrapolate: 'clamp',
  }), [distance, offset])
  const scroll = useMemo(() => Animated.event(
    [{ nativeEvent: { contentOffset: { y: offset } } }], { useNativeDriver, listener: onScroll },
  ), [offset, onScroll])

  return (
    <RootPart style={[{ flex: 1, overflow: 'hidden' }, containerStyle]}>
      <Animated.ScrollView
        ref={ref} scrollEventThrottle={16} {...props} horizontal={false} onScroll={scroll}
        contentContainerStyle={[contentContainerStyle, { paddingTop: expanded }]}
      >
        {children}
      </Animated.ScrollView>
      <Animated.View
        pointerEvents="box-none"
        style={[
          { position: 'absolute', top: 0, left: 0, right: 0 }, headerStyle,
          { height: expanded, transform: [{ translateY: Animated.multiply(progress, -distance) }] },
        ]}
      >{renderHeader({ offset, progress })}</Animated.View>
    </RootPart>
  )
}
