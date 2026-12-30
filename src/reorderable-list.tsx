import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'
import type { StyleProp, ViewProps, ViewStyle } from 'react-native'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import Animated, { ReduceMotion, useAnimatedReaction, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated'
import type { SharedValue } from 'react-native-reanimated'
import { runOnJS } from 'react-native-worklets'
import { clamp } from './internal/geometry.js'
import { dragOffset, moveItem } from './internal/drag.js'
import { useControllableState } from './internal/state.js'
import { createPart } from './internal/parts.js'

const RowPart = createPart('ReorderableList.row', 'View', Animated.View, true)
const RootPart = createPart('ReorderableList.root', 'View', View)

export { moveItem }
export interface ReorderableListProps<Item> extends Omit<ViewProps, 'children'> {
  data?: readonly Item[]
  defaultData?: readonly Item[]
  onReorder?: (items: readonly Item[], move: { from: number; to: number }) => void
  keyExtractor: (item: Item) => string
  renderItem: (item: Item, index: number) => ReactNode
  itemLabel: (item: Item, index: number) => string
  itemHeight: number
  itemStyle?: StyleProp<ViewStyle>
  activeStyle?: StyleProp<ViewStyle>
  moveUpLabel?: string
  moveDownLabel?: string
  disabled?: boolean
  delayLongPress?: number
}

interface RowProps {
  index: number
  count: number
  label: string
  height: number
  delay: number
  disabled: boolean
  source: SharedValue<number>
  destination: SharedValue<number>
  delta: SharedValue<number>
  move: (from: number, to: number) => void
  children: ReactNode
  itemStyle?: StyleProp<ViewStyle>
  activeStyle?: StyleProp<ViewStyle>
  moveUpLabel: string
  moveDownLabel: string
}

function Row({
  index, count, label, height, delay, disabled, source, destination, delta, move, children,
  itemStyle, activeStyle, moveUpLabel, moveDownLabel,
}: RowProps) {
  const [dragging, setDragging] = useState(false)
  const origin = useSharedValue(0)
  // React restores arbitrary consumer styles, including properties absent
  // from itemStyle. Only the two transitions cross over to the JS thread.
  useAnimatedReaction(
    () => { 'worklet'; return source.get() === index },
    (active, previous) => {
      'worklet'
      if (active !== (previous ?? false)) runOnJS(setDragging)(active)
    },
  )
  // On Android the gesture handler can reset translation on the first
  // movement after a long hold. Follow the finger from its window position.
  const pan = Gesture.Pan().enabled(!disabled).maxPointers(1).activateAfterLongPress(delay)
    .onBegin((event) => {
      'worklet'
      origin.set(event.absoluteY)
    })
    .onStart(() => {
      'worklet'
      if (source.get() !== -1) return
      delta.set(0)
      source.set(index)
      destination.set(index)
    })
    .onUpdate((event) => {
      'worklet'
      if (source.get() !== index) return
      const offset = clamp(event.absoluteY - origin.get(), -index * height, (count - index - 1) * height)
      delta.set(offset)
      destination.set(index + Math.round(offset / height))
    })
    .onFinalize((event, success) => {
      'worklet'
      if (source.get() !== index) return
      const to = clamp(index + Math.round((event.absoluteY - origin.get()) / height), 0, count - 1)
      source.set(-1)
      destination.set(-1)
      delta.set(0)
      if (success && to !== index) runOnJS(move)(index, to)
    })
  const raisedZ = StyleSheet.flatten(activeStyle)?.zIndex ?? 1
  const baseZ = StyleSheet.flatten(itemStyle)?.zIndex ?? 0
  const motion = useAnimatedStyle(() => {
    'worklet'
    const from = source.get()
    const active = from === index
    const target = dragOffset(index, from, destination.get(), height)
    const translateY = active ? delta.get() : from < 0 ? 0
      : withTiming(target, { duration: 150, reduceMotion: ReduceMotion.System })
    return {
      zIndex: active ? raisedZ : baseZ,
      transform: [{ translateY }],
    }
  })
  return (
    <GestureDetector gesture={pan}>
      <RowPart
        accessible collapsable={false} accessibilityLabel={label} accessibilityState={{ disabled }}
        accessibilityValue={{ min: 1, max: count, now: index + 1 }}
        accessibilityActions={disabled ? [] : [
          ...(index > 0 ? [{ name: 'moveUp', label: moveUpLabel }] : []),
          ...(index < count - 1 ? [{ name: 'moveDown', label: moveDownLabel }] : []),
        ]}
        onAccessibilityAction={({ nativeEvent: { actionName } }) => {
          if (actionName === 'moveUp') move(index, index - 1)
          if (actionName === 'moveDown') move(index, index + 1)
        }}
        style={[itemStyle, dragging && activeStyle, { height }, motion]}
      >{children}</RowPart>
    </GestureDetector>
  )
}

export function ReorderableList<Item>({
  data, defaultData = [], onReorder, renderItem, keyExtractor, itemLabel, itemHeight, disabled,
  itemStyle, activeStyle, moveUpLabel = 'Move up', moveDownLabel = 'Move down', delayLongPress = 250, ...props
}: ReorderableListProps<Item>) {
  const [items, setItems] = useControllableState(data, defaultData)
  const source = useSharedValue(-1)
  const destination = useSharedValue(-1)
  const delta = useSharedValue(0)
  const height = Number.isFinite(itemHeight) ? Math.max(1, itemHeight) : 1
  const delay = Number.isFinite(delayLongPress) ? Math.max(0, delayLongPress) : 250
  const ids = items.map(keyExtractor)
  const order = JSON.stringify(ids)
  useEffect(() => {
    source.set(-1)
    destination.set(-1)
    delta.set(0)
  }, [source, destination, delta, order, disabled, height])

  const move = (from: number, to: number) => {
    if (disabled) return
    const next = moveItem(items, from, to)
    if (next === items) return
    setItems(next)
    onReorder?.(next, { from, to })
  }
  return (
    <RootPart {...props}>
      {items.map((item, index) => (
        <Row
          key={ids[index]} index={index} count={items.length} label={itemLabel(item, index)}
          height={height} delay={delay} disabled={Boolean(disabled || items.length < 2)}
          {...{ source, destination, delta, move, itemStyle, activeStyle, moveUpLabel, moveDownLabel }}
        >{renderItem(item, index)}</Row>
      ))}
    </RootPart>
  )
}
