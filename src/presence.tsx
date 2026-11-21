import { useLayoutEffect, useRef, useState } from 'react'
import { Animated } from 'react-native'
import type { ViewProps } from 'react-native'
import { useNativeDriver, useSystemReducedMotion } from './internal/motion.js'

export interface PresenceProps extends ViewProps {
  visible: boolean
  duration?: number
  fromOpacity?: number
  fromTranslateY?: number
  fromScale?: number
  animateOnMount?: boolean
}

export function Presence({
  visible, duration = 220, fromOpacity = 0, fromTranslateY = 0, fromScale = 1, animateOnMount = true,
  style, ...props
}: PresenceProps) {
  const [mounted, setMounted] = useState(visible)
  const progress = useRef(new Animated.Value(visible && !animateOnMount ? 1 : 0)).current
  const reduced = useSystemReducedMotion()

  useLayoutEffect(() => {
    if (visible && !mounted) {
      setMounted(true)
      return
    }
    if (!mounted) return
    const animation = Animated.timing(progress, {
      toValue: visible ? 1 : 0, duration: reduced ? 0 : duration, useNativeDriver, isInteraction: false,
    })
    animation.start(({ finished }) => { if (finished && !visible) setMounted(false) })
    return () => animation.stop()
  }, [visible, mounted, duration, progress, reduced])

  if (!mounted) return null
  return (
    <Animated.View
      {...props}
      pointerEvents={visible ? props.pointerEvents : 'none'}
      accessibilityElementsHidden={!visible}
      importantForAccessibility={visible ? props.importantForAccessibility : 'no-hide-descendants'}
      style={[
        style,
        {
          opacity: progress.interpolate({ inputRange: [0, 1], outputRange: [fromOpacity, 1] }),
          transform: [
            { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [fromTranslateY, 0] }) },
            { scale: progress.interpolate({ inputRange: [0, 1], outputRange: [fromScale, 1] }) },
          ],
        },
      ]}
    />
  )
}
