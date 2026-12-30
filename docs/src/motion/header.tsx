import { Text, View } from 'react-native'
import { ReanimatedCollapsibleHeader } from '@madreir/react-native-headless-ui/reanimated/motion'

export function TrainTimes() {
  return (
    <View style={{ height: 340 }}>
      <ReanimatedCollapsibleHeader height={120} collapsedHeight={48}
        headerStyle={{ backgroundColor: 'white', justifyContent: 'flex-end' }}
        renderHeader={() => <Text style={{ padding: 12, fontWeight: '600' }}>Departures</Text>}>
        {Array.from({ length: 12 }, (_, hour) => (
          <Text key={hour} style={{ padding: 16 }}>{hour + 10}:00</Text>
        ))}
      </ReanimatedCollapsibleHeader>
    </View>
  )
}
