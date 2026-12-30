import { useLayoutEffect, useRef } from 'react'
import type { ComponentProps, ReactNode } from 'react'
import { Text, TextInput, View } from 'react-native'
import type { StyleProp, ViewStyle } from 'react-native'
import { isInputLocked, useControllableState } from './internal/state.js'
import { Pressable } from './pressable.js'
import type { PressableProps } from './pressable.js'
import { createPart } from './internal/parts.js'

const RootPart = createPart('SearchField.root', 'View', View)
const InputPart = createPart('SearchField.input', 'TextInput', TextInput)
const ClearLabelPart = createPart('SearchField.clearLabel', 'Text', Text)

export interface SearchFieldProps extends Omit<ComponentProps<typeof TextInput>, 'children' | 'onChangeText'> {
  onValueChange?: (value: string) => void
  onSearch?: (value: string) => void
  delay?: number
  disabled?: boolean
  containerStyle?: StyleProp<ViewStyle>
  leading?: ReactNode
  clearLabel?: string
  clearStyle?: PressableProps['style']
  renderClear?: PressableProps['children']
}

export function SearchField({
  value, defaultValue = '', onValueChange, onSearch, delay = 250, disabled,
  containerStyle, style, leading, clearLabel = 'Clear', renderClear, clearStyle,
  onSubmitEditing, ...props
}: SearchFieldProps) {
  const [query, setQuery] = useControllableState(value, defaultValue, onValueChange)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const search = useRef({ query, onSearch })
  const pending = useRef<string | null>(null)
  const locked = isInputLocked(props, disabled)
  useLayoutEffect(() => {
    search.current = { query, onSearch }
    if (pending.current !== query) clearTimeout(timer.current)
  }, [query, onSearch])
  useLayoutEffect(() => () => clearTimeout(timer.current), [locked, delay])
  const change = (next: string) => {
    if (locked) return
    setQuery(next)
    clearTimeout(timer.current)
    if (next && delay > 0 && Number.isFinite(delay) && onSearch) {
      pending.current = next
      timer.current = setTimeout(() => {
        pending.current = null
        if (search.current.query === next) search.current.onSearch?.(next)
      }, delay)
    } else {
      pending.current = null
      onSearch?.(next)
    }
  }
  return (
    <RootPart style={[{ flexDirection: 'row', alignItems: 'center' }, containerStyle]}>
      {leading}
      <InputPart
        returnKeyType="search" accessibilityRole="search" autoCorrect={false}
        {...props}
        editable={!locked} readOnly={locked} value={query} style={[{ flex: 1 }, style]}
        accessibilityState={{ ...props.accessibilityState, disabled: locked }}
        onChangeText={change}
        onSubmitEditing={(event) => {
          clearTimeout(timer.current)
          pending.current = null
          if (!locked) onSearch?.(query)
          onSubmitEditing?.(event)
        }}
      />
      {query.length > 0 && !locked && (
        <Pressable part="SearchField.clear" accessibilityLabel={clearLabel} style={clearStyle} onPress={() => change('')}>
          {renderClear ?? <ClearLabelPart>{clearLabel}</ClearLabelPart>}
        </Pressable>
      )}
    </RootPart>
  )
}
