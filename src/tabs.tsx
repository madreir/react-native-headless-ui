import { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Animated, Platform, View } from 'react-native'
import type { LayoutRectangle, StyleProp, ViewProps, ViewStyle } from 'react-native'
import { Pressable } from './pressable.js'
import type { PressableProps, PressState } from './pressable.js'
import { useControllableState } from './internal/state.js'
import { useNativeDriver, useSystemReducedMotion } from './internal/motion.js'

const TabsContext = createContext<{
  value: string
  select: (value: string) => void
  id: string
  segmented: boolean
} | null>(null)
const LayoutContext = createContext<{
  layouts: Record<string, LayoutRectangle>
  updateLayout: (value: string, layout?: LayoutRectangle) => void
} | null>(null)

function useTabs() {
  const context = useContext(TabsContext)
  if (!context) throw new Error('Tab controls must be inside Tabs or SegmentedControl')
  return context
}

export interface TabsProps extends ViewProps {
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  variant?: 'tabs' | 'segmented'
}

export function Tabs({ value, defaultValue = '', onValueChange, variant = 'tabs', ...props }: TabsProps) {
  const [selected, select] = useControllableState(value, defaultValue, onValueChange)
  const id = useId()
  return (
    <TabsContext.Provider value={{ value: selected, select, id, segmented: variant === 'segmented' }}>
      <View {...props} />
    </TabsContext.Provider>
  )
}

export function TabList({ style, ...props }: ViewProps) {
  const { segmented } = useTabs()
  const [layouts, setLayouts] = useState<Record<string, LayoutRectangle>>({})
  const updateLayout = useCallback((value: string, layout?: LayoutRectangle) => {
    setLayouts((current) => {
      if (layout) return { ...current, [value]: layout }
      if (!Object.hasOwn(current, value)) return current
      const next = { ...current }
      delete next[value]
      return next
    })
  }, [])

  return (
    <LayoutContext.Provider value={{ layouts, updateLayout }}>
      <View {...props} accessibilityRole={segmented ? 'radiogroup' : 'tablist'} style={[{ flexDirection: 'row' }, style]} />
    </LayoutContext.Provider>
  )
}

export type TabState = PressState & { selected: boolean }
export interface TabProps extends Omit<PressableProps, 'children' | 'style'> {
  value: string
  children?: ReactNode | ((state: TabState) => ReactNode)
  style?: StyleProp<ViewStyle> | ((state: TabState) => StyleProp<ViewStyle>)
}

export function Tab({ value, children, style, onPress, onLayout, accessibilityState, ...props }: TabProps) {
  const { value: active, select, id, segmented } = useTabs()
  const updateLayout = useContext(LayoutContext)?.updateLayout
  const selected = value === active
  const suffix = encodeURIComponent(value)

  useEffect(() => () => updateLayout?.(value), [updateLayout, value])

  return (
    <Pressable
      {...props}
      {...(Platform.OS === 'web' && !segmented ? { 'aria-controls': id + '-panel-' + suffix } : {})}
      nativeID={id + '-tab-' + suffix}
      accessibilityRole={segmented ? 'radio' : 'tab'}
      accessibilityState={{ ...accessibilityState, ...(segmented ? { checked: selected } : { selected }) }}
      onPress={(event) => { select(value); onPress?.(event) }}
      onLayout={(event) => { updateLayout?.(value, event.nativeEvent.layout); onLayout?.(event) }}
      style={(state) => typeof style === 'function' ? style({ ...state, selected }) : style}
    >
      {(state) => typeof children === 'function' ? children({ ...state, selected }) : children}
    </Pressable>
  )
}

export interface TabPanelProps extends ViewProps {
  value: string
  keepMounted?: boolean
}

export function TabPanel({ value, keepMounted = false, style, ...props }: TabPanelProps) {
  const { value: active, id } = useTabs()
  const selected = value === active
  if (!selected && !keepMounted) return null
  const suffix = encodeURIComponent(value)
  const webProps = Platform.OS === 'web' ? { role: 'tabpanel' as const, 'aria-labelledby': id + '-tab-' + suffix } : {}
  return (
    <View
      {...props}
      {...webProps}
      nativeID={id + '-panel-' + suffix}
      style={[style, !selected && { display: 'none' }]}
      accessibilityElementsHidden={!selected}
      importantForAccessibility={selected ? 'auto' : 'no-hide-descendants'}
    />
  )
}

export function TabIndicator({ style, ...props }: Animated.AnimatedProps<ViewProps>) {
  const { value } = useTabs()
  const layout = useContext(LayoutContext)?.layouts[value]
  const x = useRef(new Animated.Value(0)).current
  const width = useRef(new Animated.Value(0)).current
  const initialized = useRef(false)
  const reduced = useSystemReducedMotion()

  useEffect(() => {
    if (!layout) return
    if (!initialized.current || reduced) {
      x.setValue(layout.x)
      width.setValue(layout.width)
      initialized.current = true
      return
    }
    const animation = Animated.parallel([
      Animated.spring(x, { toValue: layout.x, useNativeDriver, speed: 24, bounciness: 0 }),
      Animated.spring(width, { toValue: layout.width, useNativeDriver, speed: 24, bounciness: 0 }),
    ])
    animation.start()
    return () => animation.stop()
  }, [layout, reduced, width, x])

  return (
    <Animated.View
      {...props}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        { position: 'absolute', bottom: 0, left: 0, height: 2 },
        style,
        { width: 1, opacity: layout ? 1 : 0, transformOrigin: 'left center', transform: [{ translateX: x }, { scaleX: width }] },
      ]}
    />
  )
}
