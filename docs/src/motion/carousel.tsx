import { Text, View } from 'react-native'
import Animated, { useAnimatedStyle } from 'react-native-reanimated'
import { Carousel } from '@madreir/react-native-headless-ui/carousel'
import { useReanimatedCarousel } from '@madreir/react-native-headless-ui/reanimated/motion'

export function Destinations() {
  const { animation, scrollRef, progress } = useReanimatedCarousel<string>()
  const marker = useAnimatedStyle(() => {
    'worklet'
    return { transform: [{ translateX: progress.get() * 20 }] }
  })
  return (
    <View>
      <Carousel data={['Kyoto', 'Tokyo', 'Osaka']} accessibilityLabel="Destinations"
        animation={animation} scrollRef={scrollRef}
        renderItem={({ item }) => <Text style={{ padding: 24 }}>{item}</Text>} />
      <Animated.View style={[{ width: 18, height: 3, backgroundColor: '#3953dd' }, marker]} />
    </View>
  )
}
