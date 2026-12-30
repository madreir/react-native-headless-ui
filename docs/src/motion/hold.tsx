import { useState } from 'react'
import { Text } from 'react-native'
import Animated, { useAnimatedStyle, useReducedMotion } from 'react-native-reanimated'
import { HoldToConfirm } from '@madreir/react-native-headless-ui/hold-to-confirm'
import { useReanimatedHold } from '@madreir/react-native-headless-ui/reanimated/motion'

export function ConfirmBooking() {
  const [booked, setBooked] = useState(false)
  const { motion, progress } = useReanimatedHold()
  const reduced = useReducedMotion()
  const fill = useAnimatedStyle(() => {
    'worklet'
    return { transform: [{ scaleX: reduced ? 1 : progress.get() }] }
  })
  return (
    <HoldToConfirm disabled={booked} duration={900} motion={motion}
      confirmLabel="Book trip" onConfirm={() => setBooked(true)} style={{ padding: 14 }}>
      <Text>{booked ? 'Booked' : 'Hold to book'}</Text>
      <Animated.View style={[{ height: 3, backgroundColor: '#3953dd', transformOrigin: 'left' }, fill]} />
    </HoldToConfirm>
  )
}
