import { Text } from 'react-native'
import Animated from 'react-native-reanimated'
import { ReanimatedParallax, useReanimatedScrollProgress } from '@madreir/react-native-headless-ui/reanimated/motion'

export function Itinerary() {
  const { scrollProps, progress } = useReanimatedScrollProgress()
  return (
    <Animated.ScrollView {...scrollProps} style={{ maxHeight: 320 }}>
      <ReanimatedParallax progress={progress} distance={48}>
        <Text style={{ fontSize: 28, padding: 24 }}>Japan</Text>
      </ReanimatedParallax>
      {Array.from({ length: 14 }, (_, day) => (
        <Text key={day} style={{ padding: 16 }}>Day {day + 1}</Text>
      ))}
    </Animated.ScrollView>
  )
}
