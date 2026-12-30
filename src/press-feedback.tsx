import { useRef } from 'react'
import { Animated } from 'react-native'
import type { GestureResponderEvent, StyleProp, ViewStyle } from 'react-native'
import { Pressable } from './pressable.js'
import type { PressableProps } from './pressable.js'
import { useNativeDriver, useSystemReducedMotion } from './internal/motion.js'

export interface PressFeedbackProps extends PressableProps {
  pressedScale?: number
  animatedStyle?: StyleProp<ViewStyle>
}

export function PressFeedback({
  pressedScale = 0.96, style, animatedStyle, onPressIn, onPressOut, ...props
}: PressFeedbackProps) {
  const scale = useRef(new Animated.Value(1)).current
  const reduced = useSystemReducedMotion()

  const animate = (toValue: number) => {
    if (reduced) {
      scale.setValue(1)
      return
    }
    Animated.spring(scale, { toValue, speed: 36, bounciness: 3, useNativeDriver, isInteraction: false }).start()
  }
  const handlePressIn = (event: GestureResponderEvent) => { animate(pressedScale); onPressIn?.(event) }
  const handlePressOut = (event: GestureResponderEvent) => { animate(1); onPressOut?.(event) }

  return (
    <Animated.View style={[animatedStyle, { transform: [{ scale }] }]}>
      <Pressable part="PressFeedback.button" {...props} style={style} onPressIn={handlePressIn} onPressOut={handlePressOut} />
    </Animated.View>
  )
}
