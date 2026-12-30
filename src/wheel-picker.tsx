import { useCallback, useEffect, useRef } from 'react'
import type { ComponentRef, ReactNode } from 'react'
import { ScrollView, Text, View } from 'react-native'
import type { StyleProp, TextStyle, ViewProps, ViewStyle } from 'react-native'
import { closestEnabled, enabledIndex } from './internal/wheel.js'
import type { WheelOption } from './internal/wheel.js'
import { isDisabled, useControllableState } from './internal/state.js'
import { useSystemReducedMotion } from './internal/motion.js'
import { StatefulPressable } from './pressable.js'
import type { PressState, PressableProps } from './pressable.js'
import { createPart } from './internal/parts.js'

const RootPart = createPart('WheelPicker.root', 'View', View)
const IndicatorPart = createPart('WheelPicker.indicator', 'View', View)
const ListPart = createPart('WheelPicker.list', 'ScrollView', ScrollView)
const LabelPart = createPart('WheelPicker.label', 'Text', Text)

export type { WheelOption }
export type WheelItemState = PressState & { selected: boolean; index: number; offset: number }
export interface WheelPickerProps<Item extends WheelOption = WheelOption> extends Omit<ViewProps, 'children'> {
  options: readonly Item[]
  accessibilityLabel: string
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  disabled?: boolean
  itemHeight?: number
  visibleItems?: number
  itemStyle?: PressableProps<WheelItemState>['style']
  textStyle?: StyleProp<TextStyle>
  indicatorStyle?: StyleProp<ViewStyle>
  renderItem?: (item: Item, state: WheelItemState) => ReactNode
}

const actions = [{ name: 'increment' }, { name: 'decrement' }]

export function WheelPicker<Item extends WheelOption>({
  options, accessibilityLabel, value, defaultValue, onValueChange, disabled,
  itemHeight = 44, visibleItems = 5, itemStyle, textStyle, indicatorStyle, renderItem,
  style, onAccessibilityAction, ...props
}: WheelPickerProps<Item>) {
  const first = enabledIndex(options, 0, 1)
  const [selected, setSelected] = useControllableState(value, defaultValue ?? options[first]?.value ?? '', onValueChange)
  const index = closestEnabled(options, options.findIndex((item) => item.value === selected), -1)
  const locked = (disabled ?? isDisabled(props)) || first === -1
  const height = Number.isFinite(itemHeight) ? Math.max(1, itemHeight) : 44
  const inset = Number.isFinite(visibleItems) ? Math.max(0, Math.floor(visibleItems / 2)) * height : 2 * height
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null)
  const initialOffset = useRef({ x: 0, y: Math.max(0, index) * height })
  const settling = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const dragging = useRef(false)
  const reduced = useSystemReducedMotion()
  const align = useCallback((animated: boolean) => {
    scroll.current?.scrollTo({ y: Math.max(0, index) * height, animated: animated && !reduced })
  }, [height, index, reduced])

  useEffect(() => {
    dragging.current = false
    align(false)
    return () => clearTimeout(settling.current)
  }, [align, locked, options.length])

  const choose = (next: number) => {
    if (locked || next < 0 || !options[next] || options[next].disabled) return
    if (next !== index) setSelected(options[next].value)
    if (value !== undefined || next === index) align(true)
  }
  const settle = (position: number) => {
    if (!dragging.current) return
    dragging.current = false
    clearTimeout(settling.current)
    choose(closestEnabled(options, position / height, index))
  }

  return (
    <RootPart
      {...props} style={[style, { height: inset * 2 + height, overflow: 'hidden' }]}
      accessible accessibilityRole="adjustable" accessibilityLabel={accessibilityLabel}
      accessibilityState={{ ...props.accessibilityState, disabled: locked }}
      accessibilityValue={{ text: options[index]?.label ?? '' }}
      accessibilityActions={locked ? [] : actions}
      onAccessibilityAction={(event) => {
        if (locked) return
        const action = event.nativeEvent.actionName
        if (action === 'increment') choose(enabledIndex(options, index + 1, 1))
        if (action === 'decrement') choose(enabledIndex(options, index - 1, -1))
        onAccessibilityAction?.(event)
      }}
    >
      <IndicatorPart
        pointerEvents="none"
        style={[{ position: 'absolute', left: 0, right: 0, top: inset, height }, indicatorStyle]}
      />
      <ListPart
        ref={scroll}
        contentOffset={initialOffset.current}
        testID={props.testID && props.testID + '-scroll'}
        accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
        contentContainerStyle={{ paddingVertical: inset }} scrollEnabled={!locked}
        snapToInterval={height} decelerationRate="fast" showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled" nestedScrollEnabled bounces={false}
        onContentSizeChange={() => { if (!dragging.current) align(false) }}
        onScrollBeginDrag={() => { clearTimeout(settling.current); dragging.current = true }}
        onScrollEndDrag={({ nativeEvent }) => {
          const y = nativeEvent.targetContentOffset?.y ?? nativeEvent.contentOffset.y
          clearTimeout(settling.current)
          settling.current = setTimeout(() => settle(y), 180)
        }}
        onMomentumScrollBegin={() => clearTimeout(settling.current)}
        onMomentumScrollEnd={({ nativeEvent }) => settle(nativeEvent.contentOffset.y)}
      >
        {options.map((item, i) => (
          <StatefulPressable part="WheelPicker.item"
            key={item.value} accessible={false} disabled={locked || item.disabled}
            getState={(state) => ({ ...state, index: i, selected: i === index, offset: i - index })}
            style={(state) => [{ justifyContent: 'center' }, typeof itemStyle === 'function' ? itemStyle(state) : itemStyle, { height }]}
            onPress={() => choose(i)}
          >
            {(state) => renderItem ? renderItem(item, state) : <LabelPart style={textStyle}>{item.label}</LabelPart>}
          </StatefulPressable>
        ))}
      </ListPart>
    </RootPart>
  )
}
