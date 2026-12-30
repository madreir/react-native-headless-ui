import { Text } from 'react-native'
import { Tabs, TabList, Tab, TabPanel } from '@madreir/react-native-headless-ui/tabs'
import { ReanimatedTabIndicator } from '@madreir/react-native-headless-ui/reanimated/motion'

export function Routes() {
  return (
    <Tabs defaultValue="map">
      <TabList style={{ flexDirection: 'row' }}>
        <Tab value="map" style={{ padding: 14 }}><Text>Map</Text></Tab>
        <Tab value="list" style={{ padding: 14 }}><Text>Saved places</Text></Tab>
        <ReanimatedTabIndicator style={{ bottom: 0, height: 3, backgroundColor: '#3953dd' }} />
      </TabList>
      <TabPanel value="map"><Text>Explore nearby</Text></TabPanel>
      <TabPanel value="list"><Text>Kyoto · Osaka</Text></TabPanel>
    </Tabs>
  )
}
