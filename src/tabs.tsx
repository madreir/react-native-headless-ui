import { createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { Animated, Platform, View } from 'react-native'
import type { LayoutRectangle, ViewProps } from 'react-native'
import { StatefulPressable } from './pressable.js'
import type { PressableProps, PressState } from './pressable.js'
import { isDisabled, useControllableState } from './internal/state.js'
import { useNativeDriver, useSystemReducedMotion } from './internal/motion.js'
import { useAnimationState } from './internal/animation.js'
import type { StateAnimation } from './internal/animation.js'
import { createPart } from './internal/parts.js'

const RootPart = createPart('Tabs.root', 'View', View)
const ListPart = createPart('Tabs.list', 'View', View)
const PanelPart = createPart('Tabs.panel', 'View', View)

const TabsContext = createContext<ReturnType<typeof useTabs> | null>(null)
const LayoutContext = createContext<{
  layouts: ReadonlyMap<string, LayoutRectangle>
  updateLayout: (value: string, layout?: LayoutRectangle) => void
} | null>(null)

function useTabsContext() {
  const context = useContext(TabsContext)
  if (!context) throw new Error('Tab controls must be inside Tabs or SegmentedControl')
  return context
}

export interface TabsState {
  value: string
}

export interface TabsOptions {
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  variant?: 'tabs' | 'segmented'
}

export interface TabsProps extends ViewProps, TabsOptions {
  animation?: StateAnimation<TabsState>
}

export function useTabs({ value, defaultValue = '', onValueChange, variant = 'tabs' }: TabsOptions = {}) {
  const [selected, select] = useControllableState(value, defaultValue, onValueChange)
  const id = useId()
  const segmented = variant === 'segmented'
  const listProps = { accessibilityRole: segmented ? 'radiogroup' : 'tablist' } as const
  const tabProps = (item: string, disabled = false) => {
    const suffix = encodeURIComponent(item)
    return {
      ...(Platform.OS === 'web' && !segmented ? { 'aria-controls': id + '-panel-' + suffix } : {}),
      nativeID: id + '-tab-' + suffix,
      accessibilityRole: segmented ? 'radio' : 'tab',
      accessibilityState: segmented ? { checked: selected === item } : { selected: selected === item },
      disabled,
      onPress: () => { if (!disabled) select(item) },
    } as const
  }
  const panelProps = (item: string) => {
    const suffix = encodeURIComponent(item)
    const active = selected === item
    return {
      ...(Platform.OS === 'web' ? { role: 'tabpanel' as const, 'aria-labelledby': id + '-tab-' + suffix } : {}),
      nativeID: id + '-panel-' + suffix,
      accessibilityElementsHidden: !active,
      importantForAccessibility: active ? 'auto' : 'no-hide-descendants',
      style: active ? undefined : { display: 'none' as const },
    } as const
  }
  return { value: selected, listProps, tabProps, panelProps }
}

export function Tabs({ value, defaultValue, onValueChange, variant, animation, ...props }: TabsProps) {
  const tabs = useTabs({ value, defaultValue, onValueChange, variant })
  useAnimationState(animation, { value: tabs.value })
  const Root = animation?.hosts.View ?? View
  return (
    <TabsContext.Provider value={tabs}>
      <RootPart host={Root} {...props} />
    </TabsContext.Provider>
  )
}

export function TabList({ style, animation, ...props }: ViewProps & { animation?: StateAnimation<TabsState> }) {
  const { listProps, value } = useTabsContext()
  useAnimationState(animation, { value })
  const Root = animation?.hosts.View ?? View
  const [layouts, setLayouts] = useState(() => new Map<string, LayoutRectangle>())
  const updateLayout = useCallback((value: string, layout?: LayoutRectangle) => {
    setLayouts((current) => {
      if (current.get(value) === layout) return current
      const next = new Map(current)
      if (layout) next.set(value, layout)
      else next.delete(value)
      return next
    })
  }, [])

  return (
    <LayoutContext.Provider value={{ layouts, updateLayout }}>
      <ListPart host={Root} {...props} {...listProps} style={[{ flexDirection: 'row' }, style]} />
    </LayoutContext.Provider>
  )
}

export type TabState = PressState & { selected: boolean }
export interface TabProps extends PressableProps<TabState> {
  value: string
}

export function Tab({ value, ...props }: TabProps) {
  const { value: active, tabProps } = useTabsContext()
  const updateLayout = useContext(LayoutContext)?.updateLayout
  const frame = useRef<LayoutRectangle | undefined>(undefined)
  const selected = value === active
  const button = tabProps(value, isDisabled(props))

  // Renaming a tab does not trigger onLayout when the native frame is unchanged.
  useLayoutEffect(() => {
    if (frame.current) updateLayout?.(value, frame.current)
    return () => updateLayout?.(value)
  }, [updateLayout, value])

  return (
    <StatefulPressable part="Tabs.tab"
      {...props} {...button}
      getState={(state) => ({ ...state, selected })}
      accessibilityState={{ ...props.accessibilityState, ...button.accessibilityState }}
      onPress={(event) => { button.onPress(); props.onPress?.(event) }}
      onLayout={(event) => {
        frame.current = event.nativeEvent.layout
        updateLayout?.(value, frame.current)
        props.onLayout?.(event)
      }}
    />
  )
}

export interface TabPanelProps extends ViewProps {
  animation?: StateAnimation<{ selected: boolean }>
  value: string
  keepMounted?: boolean
}

export function TabPanel({ value, keepMounted = false, style, animation, ...props }: TabPanelProps) {
  const { value: active, panelProps } = useTabsContext()
  const selected = value === active
  useAnimationState(animation, { selected })
  const Root = animation?.hosts.View ?? View
  if (!selected && !keepMounted) return null
  const panel = panelProps(value)
  return <PanelPart host={Root} {...props} {...panel} style={[style, panel.style]} />
}

export function useTabIndicatorLayout() {
  const { value } = useTabsContext()
  return useContext(LayoutContext)?.layouts.get(value)
}

export function TabIndicator({ style, ...props }: Animated.AnimatedProps<ViewProps>) {
  const layout = useTabIndicatorLayout()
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
