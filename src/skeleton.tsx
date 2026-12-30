import { useEffect, useRef } from 'react'
import type { ComponentType, ReactNode } from 'react'
import { Animated, Platform, StyleSheet, View } from 'react-native'
import type { StyleProp, ViewProps, ViewStyle } from 'react-native'
import { clamp } from './internal/geometry.js'
import { useNativeDriver, useSystemReducedMotion } from './internal/motion.js'
import { stateLabel } from './internal/state.js'
import { createPart } from './internal/parts.js'

const RootPart = createPart('Skeleton.root', 'View', View)
const ContentPart = createPart('Skeleton.content', 'View', View)

export interface SkeletonProps extends ViewProps {
  placeholderHost?: ComponentType<ViewProps>
  loading?: boolean
  placeholder?: ReactNode
  placeholderStyle?: StyleProp<ViewStyle>
  duration?: number
  minOpacity?: number
}

export function Skeleton({
  placeholderHost: Placeholder, loading = true, placeholder, placeholderStyle, duration = 800, minOpacity = 0.45, children, accessibilityState, ...props
}: SkeletonProps) {
  const reduced = useSystemReducedMotion()
  const opacity = useRef(new Animated.Value(1)).current
  useEffect(() => {
    opacity.setValue(1)
    if (Placeholder || !loading || duration <= 0 || reduced) return
    const fade = (toValue: number) => Animated.timing(opacity, { toValue, useNativeDriver, duration, isInteraction: false })
    const motion = Animated.loop(Animated.sequence([fade(clamp(minOpacity, 0, 1)), fade(1)]))
    motion.start()
    return () => motion.stop()
  }, [opacity, loading, duration, minOpacity, reduced, Placeholder])

  return (
    <RootPart {...props} accessibilityState={{ ...accessibilityState, busy: loading }}
      accessibilityLabel={stateLabel(Platform.OS, loading, props.accessibilityLabel)}>
      <ContentPart
        pointerEvents={loading ? 'none' : 'auto'} accessibilityElementsHidden={loading}
        importantForAccessibility={loading ? 'no-hide-descendants' : 'auto'} style={loading && { opacity: 0 }}
      >{children}</ContentPart>
      {loading && (Placeholder ? (
        <Placeholder
          pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
          style={[children != null && StyleSheet.absoluteFill, placeholderStyle]}
        >{placeholder}</Placeholder>
      ) : (
        <Animated.View
          pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
          style={[children != null && StyleSheet.absoluteFill, placeholderStyle, { opacity }]}
        >{placeholder}</Animated.View>
      ))}
    </RootPart>
  )
}
