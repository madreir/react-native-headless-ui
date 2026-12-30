import { useRef, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { GestureDetector } from 'react-native-gesture-handler'
import { useReanimatedHold } from '@madreir/react-native-headless-ui/reanimated/motion'
import { useAnimatedStyle } from '@madreir/react-native-headless-ui/reanimated'
import Reanimated from 'react-native-reanimated'
import { Pressable } from '@madreir/react-native-headless-ui/pressable'
import { HoldToConfirm } from '@madreir/react-native-headless-ui/hold-to-confirm'
import { Swipeable } from '@madreir/react-native-headless-ui/swipeable'
import { ReorderableList } from '@madreir/react-native-headless-ui/reorderable-list'
import { SplitView } from '@madreir/react-native-headless-ui/split-view'
import { ZoomView } from '@madreir/react-native-headless-ui/zoom-view'
import type { ZoomHandle } from '@madreir/react-native-headless-ui/zoom-view'
import { useDragToSnap } from '@madreir/react-native-headless-ui/drag-to-snap'
import { ArrowRight, Bookmark, GripVertical, Minus, Plus, Trash2 } from './icons'
import { Action, Hint, IconButton, styles, Txt, useColors } from './ui'
import { Landscape } from './Landscape'

function Press() {
  const c = useColors()
  const [bookmarked, setBookmarked] = useState(false)
  return (
    <Pressable testID="bookmark" accessibilityState={{ selected: bookmarked }} onPress={() => setBookmarked(!bookmarked)}
      style={({ pressed }) => [styles.control, { backgroundColor: pressed ? c.line : c.tint, minHeight: 65 }]}>
      {({ pressed }) => (
        <>
          <Bookmark size={20} color={c.accent} fill={bookmarked ? c.accent : 'none'} />
          <Txt tone="accent" style={styles.title}>{pressed ? 'Release to toggle' : bookmarked ? 'Bookmarked' : 'Bookmark trip'}</Txt>
        </>
      )}
    </Pressable>
  )
}

function Hold() {
  const { motion, progress } = useReanimatedHold()
  const fill = useAnimatedStyle(() => {
    'worklet'
    return { transform: [{ scaleX: progress.get() }] }
  })
  const c = useColors()
  const [status, setStatus] = useState('Hold the button for a full second.')
  return (
    <>
      <HoldToConfirm motion={motion} testID="hold" duration={1000} accessibilityLabel="Hold to archive" confirmLabel="Archive"
        onConfirm={() => setStatus('Trip archived')} onCancel={() => setStatus('Released too early')}
        style={[styles.control, { overflow: 'hidden', backgroundColor: c.tint, height: 56 }]}>
        {({ confirmed }) => (
          <>
            <Reanimated.View pointerEvents="none" style={[StyleSheet.absoluteFill, {
              backgroundColor: c.accent, opacity: 0.26, transformOrigin: 'left center',
            }, fill]} />
            <Txt style={styles.title}>{confirmed ? 'Archived' : 'Hold to archive'}</Txt>
          </>
        )}
      </HoldToConfirm>
      <Hint accessibilityLiveRegion="polite">{status}</Hint>
    </>
  )
}

function Swipe() {
  const c = useColors()
  const [removed, setRemoved] = useState(false)
  if (removed) return <Action secondary onPress={() => setRemoved(false)}>Undo removal</Action>
  return (
    <>
      <Swipeable overshootRight={false} containerStyle={{ borderRadius: 16 }}
        renderRightActions={() => (
          <Pressable style={[styles.center, { width: 82, backgroundColor: c.rose }]}
            accessibilityLabel="Remove trip" onPress={() => setRemoved(true)}>
            <Trash2 color={c.danger} size={22} />
          </Pressable>
        )}>
        <View testID="swipe-row" style={[styles.row, { padding: 14, backgroundColor: c.inset }]}>
          <View style={{ width: 66, height: 56, overflow: 'hidden', borderRadius: 11 }}><Landscape variant={2} /></View>
          <View><Txt style={styles.title}>Kyoto</Txt><Hint>April 10 – 13</Hint></View>
        </View>
      </Swipeable>
      <Hint>Swipe left to reveal the action.</Hint>
    </>
  )
}

function Reorder() {
  const c = useColors()
  const [stops, setStops] = useState<readonly string[]>(['Tokyo', 'Kyoto', 'Hakone', 'Osaka'])
  return (
    <>
      <Hint>Hold a stop, then drag it to a new position.</Hint>
      <ReorderableList testID="stops" data={stops} onReorder={setStops} itemHeight={63} keyExtractor={(item) => item}
        itemLabel={(item) => item} itemStyle={{ paddingVertical: 3 }} activeStyle={{ opacity: 0.73 }}
        renderItem={(item, i) => (
          <View style={[styles.flex, styles.row, { backgroundColor: c.inset, borderRadius: 14, paddingHorizontal: 15 }]}>
            <Hint tone="accent">0{i + 1}</Hint>
            <Txt style={[styles.flex, styles.title]}>{item}</Txt>
            <GripVertical size={18} color={c.sub} />
          </View>
        )} />
      <Hint>{stops.join(' → ')}</Hint>
    </>
  )
}

function Compare() {
  const c = useColors()
  const [value, setValue] = useState(0.5)
  return (
    <>
      <SplitView value={value} onValueChange={setValue} minFirst={54} minSecond={54} handleSize={42}
        style={{ height: 175, overflow: 'hidden', borderRadius: 15 }}
        handleStyle={[styles.center, { backgroundColor: c.inset }]}
        renderHandle={() => <GripVertical size={20} color={c.ink} />}
        first={<Landscape />} second={<Landscape variant={2} />} />
      <View style={styles.between}>
        <Hint>Day · {Math.round(value * 100)}%</Hint><Hint>Night · {100 - Math.round(value * 100)}%</Hint>
      </View>
    </>
  )
}

function Zoom() {
  const c = useColors()
  const ref = useRef<ZoomHandle>(null)
  const [scale, setScale] = useState(1)
  return (
    <>
      <ZoomView accessibilityLabel="Mount Fuji" testID="zoom" ref={ref} maxScale={4}
        style={{ height: 216, borderRadius: 15 }} onScaleChange={setScale}>
        <Landscape />
      </ZoomView>
      <View style={styles.between}>
        <IconButton label="Zoom out" onPress={() => ref.current?.zoomTo(scale - 0.5)}><Minus size={19} color={c.ink} /></IconButton>
        <Pressable style={styles.target} accessibilityLabel={'Reset zoom, ' + Math.round(scale * 100) + '%'}
          onPress={() => ref.current?.reset()}>
          <Txt style={[styles.title, styles.numeric]}>{Math.round(scale * 100)}%</Txt>
        </Pressable>
        <IconButton label="Zoom in" onPress={() => ref.current?.zoomTo(scale + 0.5)}><Plus size={19} color={c.ink} /></IconButton>
      </View>
      <Hint>Pinch or double tap, then pan the image.</Hint>
    </>
  )
}

const points = [0, 90, 180]
function Snap() {
  const c = useColors()
  const [target, setTarget] = useState(0)
  const { gesture, animatedStyle, snapTo } = useDragToSnap({ points, onSnap: setTarget })
  return (
    <>
      <View style={{ alignSelf: 'center', width: 228, height: 48, borderRadius: 24, backgroundColor: c.inset }}>
        {points.map((position, index) => (
          <Pressable key={position} accessibilityLabel={'Stop ' + (index + 1)} onPress={() => snapTo(position)}
            style={[styles.target, { position: 'absolute', left: position, width: 48, height: 48 }]}>
            <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: c.faint }} />
          </Pressable>
        ))}
        <GestureDetector gesture={gesture}>
          <Reanimated.View testID="snap" style={[styles.center, { width: 48, height: 48, borderRadius: 24, backgroundColor: c.accent }, animatedStyle]}>
            <ArrowRight size={20} color={c.panel} />
          </Reanimated.View>
        </GestureDetector>
      </View>
      <Hint style={{ textAlign: 'center' }}>Stop {points.indexOf(target) + 1} of 3</Hint>
    </>
  )
}

export const gestures = {
  pressable: Press, 'hold-to-confirm': Hold, swipeable: Swipe, 'reorderable-list': Reorder, 'split-view': Compare,
  'zoom-view': Zoom, 'drag-to-snap': Snap,
}
