import { useState } from 'react'
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native'
import { Tabs, Tab, TabList, TabPanel } from '@madreir/react-native-headless-ui/tabs'
import { ReanimatedTabIndicator } from '@madreir/react-native-headless-ui/reanimated/motion'
import { AnimatedCheckboxDemo, CarouselDemo, ComboboxDemo, ControlsDemo, NumberDemo, OverlayDemo, SelectDemo, SheetsDemo, ToggleGroupDemo } from '../../examples/showcase'
import { MotionDemo, SheetContentDemo } from './ExtraDemos'
import { GlassDemo } from './GlassDemo'

const destinations = [
  { key: 'controls', label: 'Controls' },
  { key: 'motion', label: 'Motion' },
  { key: 'sheets', label: 'Overlays' },
  ...(Platform.OS === 'ios' ? [{ key: 'glass', label: 'Liquid Glass' }] : []),
]

export default function ClassicExamples() {
  const [active, setActive] = useState('controls')
  return (
    <View style={styles.root}>
      <Tabs value={active} onValueChange={setActive} style={styles.root}>
        <TabList style={styles.navigation}>
          <ReanimatedTabIndicator style={styles.indicator} />
          {destinations.map(({ key, label }) => (
            <Tab key={key} value={key} style={styles.destination}>
              {({ selected }) => <Text style={selected ? styles.selected : styles.label}>{label}</Text>}
            </Tab>
          ))}
        </TabList>
        <TabPanel value="controls" style={styles.root}>
          <ScrollView automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled" contentContainerStyle={styles.page}>
            <Demo title="Combobox"><ComboboxDemo /></Demo>
            <Demo title="Form controls"><ControlsDemo /></Demo>
            <Demo title="Animated Checkbox"><AnimatedCheckboxDemo /></Demo>
            <Demo title="Select"><SelectDemo /></Demo>
            <Demo title="Toggle Group"><ToggleGroupDemo /></Demo>
            <Demo title="Carousel and Parallax"><CarouselDemo /></Demo>
          </ScrollView>
        </TabPanel>
        <TabPanel value="motion" style={styles.root}>
          <ScrollView contentContainerStyle={styles.page}>
            <Demo title="Animated Number and Segmented Control"><NumberDemo /></Demo>
            <MotionDemo />
          </ScrollView>
        </TabPanel>
        <TabPanel value="sheets" style={styles.root}>
          <ScrollView contentContainerStyle={styles.page}>
            <Demo title="Bottom Sheet and Action Sheet"><SheetsDemo /></Demo>
            <Demo title="Scrollables and Text Input"><SheetContentDemo /></Demo>
            <Demo title="Dialog, Accordion, and Swipeable"><OverlayDemo /></Demo>
          </ScrollView>
        </TabPanel>
        {Platform.OS === 'ios' ? (
          <TabPanel value="glass" style={styles.root}><GlassDemo /></TabPanel>
        ) : null}
      </Tabs>
    </View>
  )
}

function Demo({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.card}>
      <Text accessibilityRole="header" style={styles.cardTitle}>{title}</Text>
      {children}
    </View>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#15121b' },
  navigation: { paddingHorizontal: 10, borderBottomWidth: 1, borderColor: '#3c3447' },
  indicator: { backgroundColor: '#d7c684' },
  destination: { flex: 1, alignItems: 'center', paddingVertical: 14, minHeight: 44 },
  selected: { color: '#d7c684', fontWeight: '600', fontSize: 13 },
  label: { color: '#b2a8c0', fontSize: 13 },
  page: { gap: 14, padding: 14, paddingBottom: 30 },
  card: { borderRadius: 13, borderWidth: 1, backgroundColor: '#1d1825', borderColor: '#3c3447', overflow: 'hidden' },
  cardTitle: { color: '#f2edf8', paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, fontWeight: '600', borderBottomWidth: 1, borderColor: '#3c3447' },
})
