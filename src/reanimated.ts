import { createElement, useMemo, useState } from 'react'
import type { DependencyList } from 'react'
import { Pressable, TextInput } from 'react-native'
import type { ImageStyle, StyleProp, TextStyle, ViewStyle } from 'react-native'
import Animated, { useAnimatedStyle as useReanimatedStyle, useSharedValue } from 'react-native-reanimated'
import type { SharedValue } from 'react-native-reanimated'
import { PartScope } from './internal/parts.js'
import type { PartStyles, PartsProps } from './internal/parts.js'
import { copyState } from './internal/animation.js'
import type { AnimatedHosts, StateAnimation as AnimationBinding } from './internal/animation.js'

export interface StateAnimation<State extends object> extends AnimationBinding<State> {
  readonly state: SharedValue<Readonly<State>>
}

const hosts: AnimatedHosts = {
  View: Animated.View,
  Pressable: Animated.createAnimatedComponent(Pressable),
  Text: Animated.Text,
  TextInput: Animated.createAnimatedComponent(TextInput),
  ScrollView: Animated.ScrollView,
}

export function useAnimatedState<State extends object>(initialState: State): StateAnimation<State> {
  const [initial] = useState(() => copyState(initialState))
  const state = useSharedValue<Readonly<State>>(initial)
  return useMemo(() => ({ state, hosts }), [state])
}

// Keep Reanimated's style handle intact while allowing it in React Native style props.
export function useAnimatedStyle<Style extends ViewStyle | TextStyle | ImageStyle>(
  updater: () => Style, dependencies?: DependencyList | null,
): Style {
  return useReanimatedStyle(updater, dependencies ? [...dependencies] : dependencies) as unknown as Style
}

const partHosts = { ...hosts, Image: Animated.Image, FlatList: Animated.FlatList }

type MotionStyle = ReturnType<typeof useReanimatedStyle>
export type AnimatedPartStyles = {
  [N in keyof PartStyles]?: StyleProp<PartStyles[N] | MotionStyle>
}

export interface AnimatedPartsProps extends Omit<PartsProps, 'styles'> {
  styles?: AnimatedPartStyles
}

/** Opt this subtree into Reanimated hosts without changing component imports. */
export function AnimatedParts({ styles, ...props }: AnimatedPartsProps) {
  // Native declarations deliberately omit the optional Reanimated peer.
  return createElement(PartScope, { ...props, styles: styles as PartStyles, hosts: partHosts })
}
