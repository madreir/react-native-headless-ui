import { createContext, createElement, useContext, useMemo } from 'react'
import type { ComponentProps, ComponentType, ElementType, ReactNode } from 'react'
import type { FlatList, Image, Pressable, ScrollView, Text, TextInput, View, ViewStyle, StyleProp } from 'react-native'
import type { PartNames } from './part-names.js'

type Native = {
  View: typeof View
  Text: typeof Text
  TextInput: typeof TextInput
  ScrollView: typeof ScrollView
  Image: typeof Image
  Pressable: typeof Pressable
  FlatList: typeof FlatList
}
type Kind = keyof Native
export type PartName = PartNames[Kind]
type KindOf<N extends PartName> = { [K in Kind]: N extends PartNames[K] ? K : never }[Kind]
export type PartProps<N extends PartName> = ComponentProps<Native[KindOf<N>]>
export type PartStyles = {
  [N in PartName]?: N extends PartNames['Pressable'] ? StyleProp<ViewStyle> : PartProps<N>['style']
}
export type PartComponents = { [N in PartName]?: ComponentType<PartProps<N>> }
export interface PartsProps {
  styles?: PartStyles
  components?: PartComponents
  children?: ReactNode
}

type Scope = Omit<PartsProps, 'children'> & { hosts?: Partial<Record<Kind, ElementType>> }
const Context = createContext<Scope>({})

export type PressablePartState = Readonly<{
  pressed: boolean
  disabled: boolean
  focused: boolean
  hovered: boolean
  [field: string]: unknown
}>

type BaseState = Pick<PressablePartState, 'pressed' | 'disabled' | 'focused' | 'hovered'>
export const PressableContext = createContext<BaseState | null>(null)

/** Each custom host reads its own row, including component fields such as selected. */
export function usePressableState(): PressablePartState | null {
  return useContext(PressableContext)
}

export function PartScope({ styles, components, hosts, children }: PartsProps & Pick<Scope, 'hosts'>) {
  const parent = useContext(Context)
  const value = useMemo(() => ({
    styles: styles ? { ...parent.styles, ...styles } : parent.styles,
    components: components ? { ...parent.components, ...components } : parent.components,
    hosts: hosts ?? parent.hosts,
  }), [styles, components, hosts, parent])
  return <Context.Provider value={value}>{children}</Context.Provider>
}

type PressHost = ComponentType<ComponentProps<typeof Pressable>>
export function usePressablePart(name: PartNames['Pressable']): {
  scoped: boolean
  component?: PressHost
  animated?: PressHost
  style?: StyleProp<ViewStyle>
} {
  const scope = useContext(Context)
  return {
    scoped: Boolean(scope.components),
    component: scope.components?.[name],
    animated: scope.hosts?.Pressable as PressHost | undefined,
    style: scope.styles?.[name],
  }
}

// Define each part once at module scope. React 19 forwards ref as a prop, so
// the measured host remains the direct native child (including in gestures).
export function createPart<K extends Exclude<Kind, 'Pressable'>, T extends ElementType>(
  name: PartNames[K], kind: K, fallback: T, alreadyAnimated = false,
) {
  function Part({ host, ...props }: ComponentProps<T> & { host?: ComponentType<ComponentProps<Native[K]>> }) {
    const scope = useContext(Context)
    const style = scope.styles?.[name]
    const Host = scope.components?.[name] ?? (host !== fallback ? host : undefined)
      ?? (alreadyAnimated ? fallback : scope.hosts?.[kind]) ?? fallback
    // Keep style handles intact. Flattening would detach Reanimated updates.
    return createElement(Host as ElementType, style == null ? props : { ...props, style: [props.style, style] })
  }
  Part.displayName = name
  return Part
}
