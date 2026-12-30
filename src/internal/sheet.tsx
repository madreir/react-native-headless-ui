import { useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react'
import type { ComponentType, ReactNode, Ref } from 'react'
import { KeyboardAvoidingView, Platform, StyleSheet, View, useWindowDimensions } from 'react-native'
import type { StyleProp, ViewStyle } from 'react-native'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import Animated, {
  cancelAnimation, interpolate, ReduceMotion, useAnimatedStyle, useSharedValue, withSpring, withTiming,
} from 'react-native-reanimated'
import type { SharedValue } from 'react-native-reanimated'
import { runOnJS } from 'react-native-worklets'
import { clamp, nearestPoint } from './geometry.js'
import { positionIndex, resolveHeight, resolveStops } from './sheet-positions.js'
import type { SnapPoint } from './sheet-positions.js'
import { SheetContext, useBottomSheet } from './sheet-context.js'
import type { BottomSheetMethods, BottomSheetState, SheetAnimationConfig } from './sheet-context.js'
import { Pressable } from '../pressable.js'
import { createPart } from './parts.js'

const RootPart = createPart('BottomSheet.root', 'View', View)
const PanelPart = createPart('BottomSheet.panel', 'View', Animated.View, true)
const BackgroundPart = createPart('BottomSheet.background', 'View', Animated.View, true)
const HandlePart = createPart('BottomSheet.handle', 'View', Animated.View, true)
const IndicatorPart = createPart('BottomSheet.indicator', 'View', Animated.View, true)
const ContentPart = createPart('BottomSheet.content', 'View', View)
const BackdropPart = createPart('BottomSheet.backdrop', 'View', Animated.View, true)

export type { BottomSheetMethods, BottomSheetState, SheetAnimationConfig, SnapPoint }
export { useBottomSheet }

export interface BottomSheetHandleProps {
  animatedIndex: SharedValue<number>
  animatedPosition: SharedValue<number>
}

export interface BottomSheetBackdropProps extends BottomSheetHandleProps {
  style?: StyleProp<ViewStyle>
  opacity?: number
  appearsOnIndex?: number
  disappearsOnIndex?: number
  pressBehavior?: 'none' | 'close' | 'collapse' | number
  enableTouchThrough?: boolean
  onPress?: () => void
  accessibilityLabel?: string
}

export interface BottomSheetProps {
  animatedIndex?: SharedValue<number>
  animatedPosition?: SharedValue<number>
  ref?: Ref<BottomSheetMethods>
  children?: ReactNode
  index?: number
  snapPoints?: readonly SnapPoint[]
  onChange?: (index: number, position: number) => void
  onAnimate?: (fromIndex: number, toIndex: number, fromPosition: number, toPosition: number) => void
  onClose?: () => void
  animateOnMount?: boolean
  enableDynamicSizing?: boolean
  enablePanDownToClose?: boolean
  enableContentPanningGesture?: boolean
  enableHandlePanningGesture?: boolean
  maxDynamicContentSize?: number
  containerHeight?: number
  topInset?: number
  bottomInset?: number
  overrideReduceMotion?: ReduceMotion
  animationConfigs?: SheetAnimationConfig
  style?: StyleProp<ViewStyle>
  backgroundStyle?: StyleProp<ViewStyle>
  handleStyle?: StyleProp<ViewStyle>
  handleIndicatorStyle?: StyleProp<ViewStyle>
  handleComponent?: ComponentType<BottomSheetHandleProps> | null
  backdropComponent?: ComponentType<BottomSheetBackdropProps> | null
  backgroundComponent?: ComponentType<BottomSheetHandleProps & { style?: StyleProp<ViewStyle> }> | null
}

const defaultOptions: SheetAnimationConfig = {}
const full = { flex: 1 }
const spring = { damping: 38, stiffness: 320, mass: 1, overshootClamping: true }

export function BottomSheet({
  ref, children, index = 0, snapPoints, onChange, onAnimate, onClose, animateOnMount = true,
  enableDynamicSizing = true, enablePanDownToClose = false, enableContentPanningGesture = true,
  enableHandlePanningGesture = true, maxDynamicContentSize = Infinity, containerHeight,
  topInset = 0, bottomInset = 0, overrideReduceMotion = ReduceMotion.System, animationConfigs = defaultOptions,
  style, backgroundStyle, handleStyle, handleIndicatorStyle, animatedIndex, animatedPosition,
  handleComponent: Handle, backdropComponent: Backdrop, backgroundComponent: Background,
}: BottomSheetProps) {
  const windowHeight = useWindowDimensions().height
  const [layoutHeight, setLayoutHeight] = useState(containerHeight ?? 0)
  const [contentHeight, setContentHeight] = useState<number>()
  const [settledIndex, setSettledIndex] = useState(-1)
  const [visible, setVisible] = useState(index >= 0)
  const available = Math.max(0, (containerHeight ?? layoutHeight) - topInset - bottomInset)
  const handleHeight = Handle === null ? 0 : 24
  const dynamicHeight = enableDynamicSizing && contentHeight !== undefined
    ? Math.min(maxDynamicContentSize, contentHeight + handleHeight)
    : undefined
  const heights = useMemo(() => resolveStops(snapPoints, available, dynamicHeight), [snapPoints, available, dynamicHeight])
  const heightsKey = heights.join(',')
  const internalPosition = useSharedValue(windowHeight)
  const position = animatedPosition ?? internalPosition
  const expandedHeight = useSharedValue(windowHeight)
  const internalIndex = useSharedValue(-1)
  const activeIndex = animatedIndex ?? internalIndex
  const scrollOffset = useSharedValue(0)
  const draggingFrom = useSharedValue(0)
  const overtake = useSharedValue(0)
  const touchStart = useSharedValue({ x: 0, y: 0 })
  const forceClosing = useSharedValue(false)
  const engaged = useSharedValue(false)
  const requested = useRef(index)
  const previousIndex = useRef(index)
  const lastSettled = useRef({ index: -1, position: windowHeight })
  const mounted = useRef(false)
  const callbacks = useRef({ onChange, onAnimate, onClose })
  callbacks.current = { onChange, onAnimate, onClose }

  const finish = useCallback((next: number, target: number, notify: boolean) => {
    const previous = lastSettled.current
    lastSettled.current = { index: next, position: target }
    setSettledIndex(next)
    if (next === -1) setVisible(false)
    if (notify && (previous.index !== next || previous.position !== target)) callbacks.current.onChange?.(next, target)
    if (notify && next === -1) callbacks.current.onClose?.()
  }, [])

  const startAnimation = useCallback((next: number, target: number, start: number) => {
    requested.current = next
    if (next >= 0) setVisible(true)
    callbacks.current.onAnimate?.(lastSettled.current.index, next, start, target)
  }, [])

  const move = (target: number, next: number, config: SheetAnimationConfig, immediate = false, notify = true) => {
    'worklet'
    const current = position.get()
    const height = Math.max(0, available - target)
    cancelAnimation(position)
    if (next !== -1 || current !== target || notify) runOnJS(startAnimation)(next, target, current)
    activeIndex.set(next)
    if (height > expandedHeight.get()) expandedHeight.set(height)
    if (immediate || current === target) {
      position.set(target)
      expandedHeight.set(height)
      forceClosing.set(false)
      runOnJS(finish)(next, target, notify)
      return
    }
    const completed = (finished?: boolean) => {
      'worklet'
      if (!finished) return
      expandedHeight.set(height)
      forceClosing.set(false)
      runOnJS(finish)(next, target, notify)
    }
    const { duration, ...springOptions } = config
    position.set(duration !== undefined
      ? withTiming(target, { duration, reduceMotion: overrideReduceMotion }, completed)
      : withSpring(target, { ...spring, ...springOptions, reduceMotion: overrideReduceMotion }, completed))
  }

  const snapToIndex = (next: number, config = animationConfigs) => {
    if (!Number.isInteger(next) || next < -1 || next >= heights.length || forceClosing.get()) return
    requested.current = next
    move(next < 0 ? available : available - heights[next], next, config)
  }
  const close = (config = animationConfigs) => snapToIndex(-1, config)
  const methods: BottomSheetState = {
    animatedPosition: position,
    animatedIndex: activeIndex,
    snapToIndex,
    snapToPosition: (point, config = animationConfigs) => {
      if (forceClosing.get()) return
      const target = available - resolveHeight(point, available)
      move(target, positionIndex(heights, available, target), config)
    },
    expand: (config) => snapToIndex(heights.length - 1, config),
    collapse: (config) => snapToIndex(0, config),
    close,
    forceClose: (config = animationConfigs) => {
      if (forceClosing.get()) return
      requested.current = -1
      forceClosing.set(true)
      move(available, -1, config)
    },
  }
  useImperativeHandle(ref, () => methods)

  useEffect(() => {
    if (!available) return
    // A layout change can replace a close animation before it calls onClose.
    const closing = forceClosing.get()
    const indexChanged = previousIndex.current !== index
    if (indexChanged) {
      requested.current = index
      previousIndex.current = index
    }
    if (!closing && !heights.length && requested.current >= 0) return
    const next = closing ? -1 : Math.max(-1, Math.min(heights.length - 1, requested.current))
    const target = next < 0 ? available : available - heights[next]
    if (!mounted.current) {
      mounted.current = true
      position.set(available)
      move(target, next, animationConfigs, !animateOnMount || next === -1, next >= 0 || closing)
    } else {
      move(target, next, animationConfigs, false, next >= 0 || indexChanged || closing)
    }
  }, [available, heightsKey, index, position, activeIndex])

  const highest = available - (heights.at(-1) ?? 0)
  const lowest = enablePanDownToClose ? available : available - (heights[0] ?? 0)
  const stops = heights.map((height) => available - height)
  if (enablePanDownToClose) stops.push(available)

  const onDragStart = (translation: number) => {
    'worklet'
    if (forceClosing.get()) return
    engaged.set(true)
    cancelAnimation(position)
    draggingFrom.set(position.get())
    overtake.set(translation)
    expandedHeight.set(Math.max(0, available - highest))
  }
  const onDragUpdate = (translation: number) => {
    'worklet'
    if (!engaged.get()) return
    position.set(clamp(draggingFrom.get() + translation - overtake.get(), highest, lowest))
  }
  const onDragEnd = (velocity: number) => {
    'worklet'
    if (!engaged.get()) return
    engaged.set(false)
    const target = nearestPoint(stops, position.get() + velocity * 0.18)
    move(target, positionIndex(heights, available, target), animationConfigs)
  }

  const handleGesture = Gesture.Pan().enabled(enableHandlePanningGesture && heights.length > 0)
    .activeOffsetY([-5, 5]).failOffsetX([-14, 14])
    .onStart((event) => { 'worklet'; onDragStart(event.translationY) })
    .onUpdate((event) => { 'worklet'; onDragUpdate(event.translationY) })
    .onEnd((event, success) => { 'worklet'; onDragEnd(success ? event.velocityY : 0) })
    .onFinalize(() => { 'worklet'; onDragEnd(0) })

  const contentGesture = Gesture.Pan().enabled(enableContentPanningGesture && heights.length > 0)
    .manualActivation(true)
    .onTouchesDown((event) => {
      'worklet'
      const touch = event.allTouches[0]
      if (touch) touchStart.set({ x: touch.absoluteX, y: touch.absoluteY })
    })
    .onTouchesMove((event, state) => {
      'worklet'
      const touch = event.allTouches[0]
      if (!touch || forceClosing.get()) return
      const start = touchStart.get()
      const y = touch.absoluteY - start.y
      const x = touch.absoluteX - start.x
      if (Math.abs(x) > 12 && Math.abs(x) > Math.abs(y)) state.fail()
      else if (y < -7 && position.get() > highest + 1) state.activate()
      else if (y > 7 && scrollOffset.get() <= 1) state.activate()
    })
    .onTouchesUp((_event, state) => {
      'worklet'
      if (!engaged.get()) state.fail()
    })
    .onStart((event) => { 'worklet'; onDragStart(event.translationY) })
    .onUpdate((event) => { 'worklet'; onDragUpdate(event.translationY) })
    .onEnd((event, success) => { 'worklet'; onDragEnd(success ? event.velocityY : 0) })
    .onFinalize(() => { 'worklet'; onDragEnd(0) })

  const motionStyle = useAnimatedStyle(() => {
    'worklet'
    return { height: expandedHeight.get(), transform: [{ translateY: position.get() }] }
  })
  const animatedProps = { animatedIndex: activeIndex, animatedPosition: position }

  return (
    <SheetContext.Provider value={{
      ...methods, scrollOffset, contentGesture, setContentHeight,
      nativeScrollAllowed: settledIndex === heights.length - 1 && settledIndex >= 0,
    }}>
      <KeyboardAvoidingView style={StyleSheet.absoluteFill} pointerEvents="box-none"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <RootPart
          style={[styles.viewport, { marginTop: topInset, marginBottom: bottomInset }]}
          pointerEvents="box-none"
          onLayout={(event) => setLayoutHeight(event.nativeEvent.layout.height + topInset + bottomInset)}
        >
          {Backdrop ? <Backdrop {...animatedProps} /> : null}
          <PanelPart
            style={[styles.sheet, style, motionStyle]}
            pointerEvents={!visible ? 'none' : 'auto'}
            accessibilityElementsHidden={!visible}
            importantForAccessibility={!visible ? 'no-hide-descendants' : 'auto'}
          >
            {Background === null ? null : Background ? <Background {...animatedProps} style={backgroundStyle} /> : (
              <BackgroundPart pointerEvents="none" style={[StyleSheet.absoluteFill, backgroundStyle]} />
            )}
            {Handle !== null ? (
              <GestureDetector gesture={handleGesture} touchAction="none">
                <HandlePart collapsable={false} style={[styles.handle, handleStyle]}>
                  {Handle ? <Handle {...animatedProps} /> : (
                    <IndicatorPart style={[styles.indicator, handleIndicatorStyle]} />
                  )}
                </HandlePart>
              </GestureDetector>
            ) : null}
            <GestureDetector gesture={contentGesture} touchAction="pan-y">
              <ContentPart collapsable={false} style={full}>{children}</ContentPart>
            </GestureDetector>
          </PanelPart>
        </RootPart>
      </KeyboardAvoidingView>
    </SheetContext.Provider>
  )
}

export function BottomSheetBackdrop({
  animatedIndex, animatedPosition, style, opacity = 0.5, appearsOnIndex = 0, disappearsOnIndex = -1,
  pressBehavior = 'close', enableTouchThrough = false, onPress, accessibilityLabel = 'Dismiss',
}: BottomSheetBackdropProps) {
  const sheet = useBottomSheet()
  const opacityStyle = useAnimatedStyle(() => {
    'worklet'
    const low = Math.min(disappearsOnIndex, appearsOnIndex - 1)
    return {
      opacity: interpolate(animatedIndex.get(), [low, appearsOnIndex], [0, opacity], 'clamp'),
    }
  })
  const pointerStyle = useAnimatedStyle(() => {
    'worklet'
    return { pointerEvents: enableTouchThrough || animatedIndex.get() <= disappearsOnIndex ? 'none' : 'auto' }
  })
  const press = () => {
    onPress?.()
    if (typeof pressBehavior === 'number') sheet.snapToIndex(pressBehavior)
    if (pressBehavior === 'close') sheet.close()
    if (pressBehavior === 'collapse') sheet.collapse()
  }
  void animatedPosition

  return (
    <BackdropPart style={[StyleSheet.absoluteFill, style, opacityStyle, pointerStyle]}>
      <Pressable part="BottomSheet.dismiss"
        accessibilityLabel={accessibilityLabel}
        accessible={pressBehavior !== 'none'}
        disabled={pressBehavior === 'none'}
        style={StyleSheet.absoluteFill}
        onPress={press}
      />
    </BackdropPart>
  )
}

const styles = StyleSheet.create({
  viewport: { flex: 1, overflow: 'hidden' },
  sheet: { position: 'absolute', top: 0, left: 0, right: 0 },
  handle: { minHeight: 24, alignItems: 'center', justifyContent: 'center' },
  indicator: { width: 32, height: 4, borderRadius: 2 },
})

export default BottomSheet
