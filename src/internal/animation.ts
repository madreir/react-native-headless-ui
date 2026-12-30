import { useLayoutEffect, useRef } from 'react'
import type { ComponentProps, ComponentType } from 'react'
import type { Pressable, ScrollView, Text, TextInput, View } from 'react-native'

export interface AnimatedHosts {
  View: ComponentType<ComponentProps<typeof View>>
  Pressable: ComponentType<ComponentProps<typeof Pressable>>
  Text: ComponentType<ComponentProps<typeof Text>>
  TextInput: ComponentType<ComponentProps<typeof TextInput>>
  ScrollView: ComponentType<ComponentProps<typeof ScrollView>>
}

export interface StateAnimation<State extends object> {
  readonly state: { set(value: Readonly<State>): void }
  readonly hosts: AnimatedHosts
}

// Copy only plain data. Worklets may freeze nested option metadata in development.
// Preserve aliases within the snapshot without mutating the caller's objects.
export function copyState<T>(value: T, seen = new WeakMap<object, unknown>()): T {
  if (!value || typeof value !== 'object') return value
  if (seen.has(value)) return seen.get(value) as T
  if (Array.isArray(value)) {
    const array: unknown[] = []
    seen.set(value, array)
    for (const item of value) array.push(copyState(item, seen))
    return array as T
  }
  const prototype = Object.getPrototypeOf(value)
  if (prototype !== Object.prototype && prototype !== null) return value
  const result = { ...value }
  seen.set(value, result)
  for (const key of Object.keys(result) as (keyof T)[]) result[key] = copyState(value[key], seen)
  return result
}

export function useAnimationState<State extends object>(animation: StateAnimation<State> | undefined, state: State) {
  const previous = useRef<{ animation: StateAnimation<State>; state: State } | undefined>(undefined)

  useLayoutEffect(() => {
    if (!animation) {
      previous.current = undefined
      return
    }
    const last = previous.current
    if (last?.animation === animation && Object.keys(state).length === Object.keys(last.state).length && Object.keys(state).every((key) => {
      const field = key as keyof State
      return Object.is(state[field], last.state[field])
    })) return
    previous.current = { animation, state }
    animation.state.set(copyState(state))
  }, [animation, state])
}
