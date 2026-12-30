import { useState } from 'react'
import { Text, View } from 'react-native'
import { ReanimatedPressFeedback, ReanimatedSkeleton } from '@madreir/react-native-headless-ui/reanimated/motion'

export function LoadingCard() {
  const [loading, setLoading] = useState(true)
  return (
    <View>
      <ReanimatedPressFeedback pressedScale={0.96} onPress={() => setLoading(!loading)}
        style={{ padding: 14 }}>
        <Text>{loading ? 'Show arrival time' : 'Load again'}</Text>
      </ReanimatedPressFeedback>
      <ReanimatedSkeleton loading={loading}
        placeholderStyle={{ backgroundColor: '#c4ccd5', borderRadius: 4 }}>
        <Text>Arrival at 18:25</Text>
      </ReanimatedSkeleton>
    </View>
  )
}
