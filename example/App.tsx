import { useState } from 'react'
import { Platform, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'
import { Tabs, Tab, TabIndicator, TabList, TabPanel } from 'react-native-headless-ui/tabs'
import { CarouselDemo, ComboboxDemo, ControlsDemo, NumberDemo, OverlayDemo, SelectDemo, SheetsDemo, ToggleGroupDemo } from '../examples/showcase'
import { MotionDemo, SheetContentDemo } from './src/ExtraDemos'
import { GlassDemo } from './src/GlassDemo'

const destinations = [
  { key: 'controls', label: 'Controls' },
  { key: 'motion', label: 'Motion' },
  { key: 'sheets', label: 'Overlays' },
  ...(Platform.OS === 'ios' ? [{ key: 'glass', label: 'Liquid Glass' }] : []),
]

export default function App() {
  const [active, setActive] = useState('controls')
  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <StatusBar barStyle="light-content" />
        <SafeAreaView style={styles.root} edges={active === 'glass' ? ['top'] : ['top', 'bottom']}>
          <View style={styles.header}>
            <Text style={styles.kicker}>REACT NATIVE</Text>
            <Text accessibilityRole="header" style={styles.title}>Headless UI</Text>
          </View>
          <Tabs value={active} onValueChange={setActive} style={styles.root}>
            <TabList style={styles.navigation}>
              <TabIndicator style={styles.indicator} />
              {destinations.map(({ key, label }) => (
                <Tab key={key} value={key} style={styles.destination}>
                  {({ selected }) => <Text style={selected ? styles.selected : styles.label}>{label}</Text>}
                </Tab>
              ))}
            </TabList>
            <TabPanel value="controls" style={styles.root}>
              <ScrollView automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled" contentContainerStyle={styles.page}>
                <Demo title="Form controls"><ControlsDemo /></Demo>
                <Demo title="Select"><SelectDemo /></Demo>
                <Demo title="Combobox"><ComboboxDemo /></Demo>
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
        </SafeAreaView>
      </SafeAreaProvider>
    </GestureHandlerRootView>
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
  header: { gap: 3, paddingHorizontal: 18, paddingVertical: 12 },
  kicker: { color: '#d7c684', fontSize: 11, letterSpacing: 1.7, fontWeight: '600' },
  title: { color: '#f2edf8', fontSize: 37, lineHeight: 44, fontWeight: '700', letterSpacing: -1.8 },
  navigation: { paddingHorizontal: 10, borderBottomWidth: 1, borderColor: '#3c3447' },
  indicator: { backgroundColor: '#d7c684' },
  destination: { flex: 1, alignItems: 'center', paddingVertical: 14, minHeight: 44 },
  selected: { color: '#d7c684', fontWeight: '600', fontSize: 13 },
  label: { color: '#b2a8c0', fontSize: 13 },
  page: { gap: 14, padding: 14, paddingBottom: 30 },
  card: { borderRadius: 13, borderWidth: 1, backgroundColor: '#1d1825', borderColor: '#3c3447', overflow: 'hidden' },
  cardTitle: { color: '#f2edf8', paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, fontWeight: '600', borderBottomWidth: 1, borderColor: '#3c3447' },
})
