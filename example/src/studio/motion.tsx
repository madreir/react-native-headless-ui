import { useState } from 'react'
import { Animated, StyleSheet, View } from 'react-native'
import Reanimated, { useAnimatedStyle as useMotionStyle, withTiming } from 'react-native-reanimated'
import { usePressableState, type PartProps } from '@madreir/react-native-headless-ui/parts'
import { AnimatedNumber } from '@madreir/react-native-headless-ui/animated-number'
import { Pressable } from '@madreir/react-native-headless-ui/pressable'
import { ReanimatedPressFeedback as PressFeedback } from '@madreir/react-native-headless-ui/reanimated/motion'
import { Presence } from '@madreir/react-native-headless-ui/presence'
import { Collapse } from '@madreir/react-native-headless-ui/collapse'
import { Parallax } from '@madreir/react-native-headless-ui/parallax'
import { useScrollProgress } from '@madreir/react-native-headless-ui/scroll-progress'
import { Rating } from '@madreir/react-native-headless-ui/rating'
import { Progress } from '@madreir/react-native-headless-ui/progress'
import { AnimatedParts, useAnimatedState, useAnimatedStyle } from '@madreir/react-native-headless-ui/reanimated'
import { ReanimatedPresence } from '@madreir/react-native-headless-ui/reanimated/motion'
import { Action, Hint, IconButton, styles, Txt, useColors, useStackedLayout } from './ui'
import { Check, Heart, Minus, Plus } from './icons'
import { Landscape } from './Landscape'
import { StopsList } from './navigation'

function Total() {
  const c = useColors()
  const stacked = useStackedLayout()
  const [total, setTotal] = useState(950)
  const amount = (
    <AnimatedNumber mode="roll" value={total} lineHeight={44} duration={600} locale="en-US"
      maxFontSizeMultiplier={2} style={{ alignSelf: 'center' }}
      formatOptions={{ style: 'currency', currency: 'USD', maximumFractionDigits: 0 }}
      textStyle={[styles.h1, styles.numeric, { color: c.ink, letterSpacing: 0 }]} />
  )
  return (
    <>
      <Hint>Travel fund</Hint>
      {stacked && amount}
      <View style={styles.between}>
        <IconButton label="Subtract 75" onPress={() => setTotal(Math.max(0, total - 75))}><Minus color={c.ink} size={20} /></IconButton>
        {!stacked && amount}
        <IconButton label="Add 75" onPress={() => setTotal(total + 75)}><Plus color={c.ink} size={20} /></IconButton>
      </View>
    </>
  )
}

function Favourite() {
  const c = useColors()
  const [saved, setSaved] = useState(false)
  return (
    <PressFeedback testID="favorite" accessibilityState={{ selected: saved }} onPress={() => setSaved(!saved)} pressedScale={0.91}
      style={[styles.control, { backgroundColor: c.rose, minHeight: 60 }]}>
      <Heart size={20} color={c.danger} fill={saved ? c.danger : 'none'} />
      <Txt tone="danger" style={styles.title}>{saved ? 'In favorites' : 'Add to favorites'}</Txt>
    </PressFeedback>
  )
}

function Notice({ animated = false }: { animated?: boolean }) {
  const c = useColors()
  const [shown, setShown] = useState(true)
  const Transition = animated ? ReanimatedPresence : Presence
  return (
    <>
      <View style={{ minHeight: 58 }}>
        <Transition visible={shown} fromScale={0.88} fromTranslateY={14} duration={330}
          style={[styles.row, { borderRadius: 16, backgroundColor: c.mint, padding: 18 }]}>
          <Check size={19} color={c.green} />
          <Txt tone="green" style={styles.title}>Trip added to your list</Txt>
        </Transition>
      </View>
      <Action onPress={() => setShown(!shown)}>{shown ? 'Hide message' : 'Show message'}</Action>
    </>
  )
}

function Extra() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Action onPress={() => setOpen(!open)}>{open ? 'Hide itinerary' : 'Show itinerary'}</Action>
      <Collapse open={open} contentStyle={{ gap: 8 }}>
        <View style={{ aspectRatio: 2, overflow: 'hidden', borderRadius: 16 }}><Landscape variant={2} /></View>
        <Txt style={styles.title}>Lake Ashi at sunset</Txt>
        <Hint>Meet your guide at 5 PM by the ferry.</Hint>
      </Collapse>
    </>
  )
}

function MovingLayer() {
  const { scrollProps, progress } = useScrollProgress(true)
  const [width, setWidth] = useState(0)
  return (
    <>
      <View style={{ height: 190, overflow: 'hidden', borderRadius: 16 }}
        onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}>
        <Parallax style={[StyleSheet.absoluteFill, { right: -100 }]} horizontal progress={progress} distance={-100}>
          <Landscape />
        </Parallax>
        <Animated.ScrollView testID="parallax" {...scrollProps} horizontal pagingEnabled showsHorizontalScrollIndicator={false}>
          {['Mount Fuji', 'Lake Ashi', 'Hakone'].map((name) => (
            <View key={name} style={{ width, alignItems: 'flex-start', justifyContent: 'flex-end', padding: 17 }}>
              <Txt style={[styles.h2, { color: 'white' }]}>{name}</Txt>
            </View>
          ))}
        </Animated.ScrollView>
      </View>
      <Hint>Swipe across the scene to move the layers.</Hint>
    </>
  )
}

function ProgressBar() {
  const c = useColors()
  const { scrollProps, progress } = useScrollProgress()
  return (
    <>
      <View style={{ backgroundColor: c.line, height: 6, borderRadius: 4 }}>
        <Animated.View style={{ borderRadius: 4, height: 6, backgroundColor: c.accent,
          transformOrigin: 'left center', transform: [{ scaleX: progress }] }} />
      </View>
      <Animated.ScrollView testID="progress-scroll" {...scrollProps} nestedScrollEnabled style={{ height: 230 }}>
        <StopsList />
      </Animated.ScrollView>
    </>
  )
}

function StarLabel({ children, ...props }: PartProps<'Rating.label'>) {
  const state = usePressableState()
  const filled = state?.filled === true
  const pressed = state?.pressed === true
  const scale = useMotionStyle(() => {
    'worklet'
    return { transform: [{ scale: withTiming(pressed ? 0.8 : filled ? 1.1 : 1, { duration: 150 }) }] }
  })
  return <Reanimated.Text {...props} style={[props.style, scale]}>{children}</Reanimated.Text>
}

function ScoreTrack({ children, ...props }: PartProps<'Progress.root'>) {
  const c = useColors()
  return (
    <View {...props}>
      <View style={{ backgroundColor: c.line, borderRadius: 4, overflow: 'hidden' }}>{children}</View>
    </View>
  )
}

function NamedParts() {
  const c = useColors()
  const [rating, setRating] = useState(3)
  const fill = useMotionStyle(() => {
    'worklet'
    return { transform: [{ scaleX: withTiming(rating / 5, { duration: 240 }) }] }
  })
  return (
    <AnimatedParts components={{ 'Rating.label': StarLabel, 'Progress.root': ScoreTrack }} styles={{
      'Rating.root': { justifyContent: 'space-between' },
      'Rating.item': { minWidth: 44, minHeight: 52, alignItems: 'center', justifyContent: 'center' },
      'Rating.label': { fontSize: 30, color: c.accent },
      'Progress.root': { minHeight: 44, justifyContent: 'center', marginVertical: -8 },
      'Progress.fill': [{ height: 8, backgroundColor: c.accent, width: '100%', transformOrigin: 'left center' }, fill],
    }}>
      <Txt style={styles.h2}>Comfort · {rating} / 5</Txt>
      <Rating testID="comfort" accessibilityLabel="Comfort" value={rating} onValueChange={setRating} allowClear />
      <Progress value={rating} max={5} accessibilityLabel="Comfort score" />
      <Hint>Tap a star. Tap it again to clear the rating.</Hint>
    </AnimatedParts>
  )
}

function Shared() {
  const c = useColors()
  const animation = useAnimatedState({ pressed: false, disabled: false, focused: false, hovered: false })
  const { state } = animation
  const style = useAnimatedStyle(() => {
    'worklet'
    return { transform: [{ scale: withTiming(state.get().pressed ? 0.85 : 1, { duration: 150 }) }] }
  })
  return (
    <Pressable testID="animated-press" animation={animation} style={[styles.control, { backgroundColor: c.tint, height: 66 }, style]}>
      {({ pressed }) => <Txt tone="accent" style={styles.title}>{pressed ? 'Pressed' : 'Press and hold'}</Txt>}
    </Pressable>
  )
}

export const motion = {
  'animated-number': Total, 'press-feedback': Favourite, presence: Notice, collapse: Extra,
  parallax: MovingLayer, 'scroll-progress': ProgressBar, parts: NamedParts, reanimated: Shared, 'reanimated/motion': () => <Notice animated />,
}
