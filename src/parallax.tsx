import { Animated } from 'react-native'
import type { ViewProps } from 'react-native'
import { useSystemReducedMotion } from './internal/motion.js'

export interface ParallaxProps extends Animated.AnimatedProps<ViewProps> {
  progress: Animated.AnimatedInterpolation<number> | Animated.Value
  distance?: number
  horizontal?: boolean
}

export function Parallax({ progress, distance = 40, horizontal = false, style, ...props }: ParallaxProps) {
  const reduced = useSystemReducedMotion()
  const translate = reduced ? 0 : (progress as Animated.AnimatedInterpolation<number>).interpolate({
    inputRange: [0, 1], outputRange: [0, distance], extrapolate: 'clamp',
  })
  return <Animated.View {...props} style={[style, { transform: horizontal ? [{ translateX: translate }] : [{ translateY: translate }] }]} />
}
