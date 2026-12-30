import { useRef, useState } from 'react'
import { Animated, StyleSheet, Text, View } from 'react-native'
import { GestureDetector } from 'react-native-gesture-handler'
import Reanimated from 'react-native-reanimated'
import {
  BottomSheetBackdrop, BottomSheetFlatList, BottomSheetModal, BottomSheetModalProvider,
  BottomSheetSectionList, BottomSheetTextInput, BottomSheetView,
} from '@madreir/react-native-headless-ui/bottom-sheet'
import type { BottomSheetBackdropProps, BottomSheetModalMethods } from '@madreir/react-native-headless-ui/bottom-sheet'
import { Collapse } from '@madreir/react-native-headless-ui/collapse'
import { useDragToSnap } from '@madreir/react-native-headless-ui/drag-to-snap'
import { Presence } from '@madreir/react-native-headless-ui/presence'
import { PressFeedback } from '@madreir/react-native-headless-ui/press-feedback'
import { useScrollProgress } from '@madreir/react-native-headless-ui/scroll-progress'

const stops = [0, 94, 188]
const shades = ['#553d66', '#695343', '#3b5650', '#4a5079', '#5e475d']
const sizes = ['55%', '85%'] as const
const sections = [
  { title: 'Color', data: ['Orchid', 'Lichen', 'Clay', 'Dusk', 'Sage', 'Indigo', 'Amber'] },
  { title: 'Motion', data: ['Slow', 'Balanced', 'Fast', 'Spring', 'Ease in', 'Ease out'] },
  { title: 'Texture', data: ['Paper', 'Linen', 'Stone', 'Glass', 'Satin', 'Matte'] },
]
const records = sections.flatMap((section) => section.data)

export function MotionDemo() {
  const [open, setOpen] = useState(false)
  const [snap, setSnap] = useState(0)
  const { gesture, animatedStyle } = useDragToSnap({ points: stops, onSnap: setSnap })
  const { progress, scrollProps } = useScrollProgress(true)

  return (
    <View style={styles.stack}>
      <View style={styles.card}>
        <Text style={styles.heading}>Presence and Collapse</Text>
        <Control label={open ? 'Hide content' : 'Show content'} onPress={() => setOpen((value) => !value)} />
        <Presence visible={open} fromTranslateY={8} fromScale={0.96}>
          <Text style={styles.content}>This label animates in and out.</Text>
        </Presence>
        <Collapse open={open} contentStyle={styles.inset}>
          <Text style={styles.content}>This panel animates to its measured height and moves the layout below it.</Text>
        </Collapse>
      </View>
      <View style={styles.card}>
        <Text style={styles.heading}>Drag to Snap</Text>
        <Text style={styles.caption}>Drag the handle along the three stops.</Text>
        <View style={styles.track}>
          {stops.map((left) => <View key={left} style={[styles.stop, { left: left + 21 }]} />)}
          <GestureDetector gesture={gesture}>
            <Reanimated.View style={[styles.marker, animatedStyle]} />
          </GestureDetector>
        </View>
        <Text accessibilityLiveRegion="polite" style={styles.caption}>Stop {stops.indexOf(snap) + 1} of 3</Text>
      </View>
      <View style={styles.card}>
        <Text style={styles.heading}>Scroll Progress</Text>
        <View style={styles.progressTrack}>
          <Animated.View style={[styles.progressFill, { transform: [{ scaleX: progress }] }]} />
        </View>
        <Animated.ScrollView horizontal showsHorizontalScrollIndicator={false}
          {...scrollProps} contentContainerStyle={styles.scrollColors}>
          {shades.map((color) => <View key={color} style={[styles.color, { backgroundColor: color }]} />)}
        </Animated.ScrollView>
      </View>
    </View>
  )
}

export function SheetContentDemo() {
  const modal = useRef<BottomSheetModalMethods<'list' | 'sections' | 'input'>>(null)
  return (
    <BottomSheetModalProvider>
      <View style={styles.stack}>
        <Control label="Present a FlatList" onPress={() => modal.current?.present('list')} />
        <Control label="Present a SectionList" onPress={() => modal.current?.present('sections')} />
        <Control label="Present a text field" onPress={() => modal.current?.present('input')} />
      </View>
      <BottomSheetModal
        ref={modal}
        name="demo-content"
        enableDynamicSizing={false}
        enablePanDownToClose
        snapPoints={sizes}
        backdropComponent={Backdrop}
        backgroundStyle={styles.sheetBackground}
        handleIndicatorStyle={styles.handle}
      >
        {({ data }) => data === 'input' ? (
          <BottomSheetView style={styles.form}>
            <Text nativeID="sheet-title" style={styles.heading}>Search</Text>
            <BottomSheetTextInput accessibilityLabel="Search" style={styles.input} placeholder="Type to search"
              placeholderTextColor="#b2a8c0" />
          </BottomSheetView>
        ) : data === 'sections' ? (
          <BottomSheetSectionList sections={sections} keyExtractor={(item) => item}
            renderSectionHeader={({ section }) => <Text style={styles.section}>{section.title}</Text>}
            renderItem={({ item }) => <Text style={styles.item}>{item}</Text>} />
        ) : (
          <BottomSheetFlatList data={records} keyExtractor={(item) => item}
            renderItem={({ item }) => <Text style={styles.item}>{item}</Text>} />
        )}
      </BottomSheetModal>
    </BottomSheetModalProvider>
  )
}

function Backdrop(props: BottomSheetBackdropProps) {
  return <BottomSheetBackdrop {...props} style={styles.backdrop} />
}

function Control({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <PressFeedback onPress={onPress} style={styles.button}>
      <Text style={styles.buttonLabel}>{label}</Text>
    </PressFeedback>
  )
}

const styles = StyleSheet.create({
  stack: { gap: 10, padding: 12 },
  card: { borderRadius: 12, borderWidth: 1, borderColor: '#3c3447', padding: 12, gap: 9, backgroundColor: '#1d1825' },
  heading: { fontSize: 16, fontWeight: '600', color: '#f2edf8' },
  caption: { color: '#b2a8c0', fontSize: 13 },
  content: { color: '#f2edf8', paddingVertical: 6 },
  inset: { paddingBottom: 8 },
  track: { width: 234, height: 44, borderRadius: 9, backgroundColor: '#322a40', justifyContent: 'center' },
  stop: { position: 'absolute', width: 4, height: 4, borderRadius: 2, backgroundColor: '#b2a8c0' },
  marker: { width: 46, height: 36, borderRadius: 8, backgroundColor: '#d7c684' },
  progressTrack: { backgroundColor: '#322a40', borderRadius: 3, height: 5, overflow: 'hidden' },
  progressFill: { height: 5, backgroundColor: '#d7c684', transformOrigin: 'left center' },
  scrollColors: { gap: 8 },
  color: { width: 124, height: 65, borderRadius: 8 },
  button: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, minHeight: 44, borderRadius: 7, backgroundColor: '#d7c684' },
  buttonLabel: { fontWeight: '600', color: '#171406' },
  backdrop: { backgroundColor: '#130f1c' },
  handle: { backgroundColor: '#b2a8c0' },
  sheetBackground: { backgroundColor: '#231e2e', borderRadius: 16 },
  section: { color: '#d7c684', backgroundColor: '#231e2e', padding: 14, fontWeight: '600' },
  item: { color: '#f2edf8', padding: 14, borderBottomWidth: 1, borderColor: '#3c3447' },
  form: { padding: 14, gap: 12 },
  input: { height: 44, backgroundColor: '#322a40', borderRadius: 8, color: '#f2edf8', paddingHorizontal: 12 },
})
