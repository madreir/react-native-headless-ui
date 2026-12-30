import { Children, useLayoutEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { Platform, StyleSheet, View } from 'react-native'
import type { ColorValue, ViewProps } from 'react-native'
import NativeTabBar from './HeadlessLiquidGlassNativeComponent'

export interface LiquidGlassTabItem {
  key: string
  title: string
  systemImage?: string
  selectedSystemImage?: string
  badge?: string
}

export interface LiquidGlassTabBarProps extends ViewProps {
  animatedIndex?: { set(index: number): void }
  tabs: readonly LiquidGlassTabItem[]
  children: ReactNode
  selectedIndex?: number
  defaultSelectedIndex?: number
  onIndexChange?: (index: number) => void
  onTabPress?: (index: number) => void
  minimizeBehavior?: 'automatic' | 'never' | 'onScrollDown' | 'onScrollUp'
  tintColor?: ColorValue
}

export const isLiquidGlassTabBarSupported = Platform.OS === 'ios'
  && Number.parseInt(String(Platform.Version), 10) >= 26

export function LiquidGlassTabBar({
  tabs, children, selectedIndex, defaultSelectedIndex = 0, onIndexChange, onTabPress, animatedIndex,
  minimizeBehavior = 'automatic', tintColor, style, ...props
}: LiquidGlassTabBarProps) {
  const [selected, setSelected] = useState(defaultSelectedIndex)
  const screens = Children.toArray(children)
  const candidate = selectedIndex ?? selected
  const index = Number.isInteger(candidate) ? Math.max(0, Math.min(candidate, tabs.length - 1)) : 0
  useLayoutEffect(() => { animatedIndex?.set(index) }, [animatedIndex, index])
  if (tabs.length < 1 || tabs.length > 5 || screens.length !== tabs.length) {
    throw new RangeError('LiquidGlassTabBar expects one to five tabs and one child per tab')
  }

  if (Platform.OS !== 'ios') {
    return <View {...props} style={[styles.root, style]}>{screens[index]}</View>
  }

  const items = tabs.map(({ title, systemImage, selectedSystemImage, badge }) => ({
    title, systemImage, selectedSystemImage, badge,
  }))
  return (
    <NativeTabBar
      {...props}
      style={[styles.root, style]}
      items={items}
      selectedIndex={index}
      minimizeBehavior={minimizeBehavior}
      tintColor={tintColor}
      onTabSelect={({ nativeEvent: { index: next } }) => {
        onTabPress?.(next)
        if (next === index) return
        if (selectedIndex === undefined) setSelected(next)
        onIndexChange?.(next)
      }}
    >
      {tabs.map((tab, position) => (
        <View key={tab.key} collapsable={false} style={StyleSheet.absoluteFill}>
          {screens[position]}
        </View>
      ))}
    </NativeTabBar>
  )
}

const styles = StyleSheet.create({ root: { flex: 1 } })
