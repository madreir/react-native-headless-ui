import { useEffect, useId, useRef, useState } from 'react'
import type { ComponentRef, ReactNode } from 'react'
import { Keyboard, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import type { StyleProp, TextStyle, ViewProps, ViewStyle } from 'react-native'
import { useControllableState } from './internal/state.js'
import { Pressable } from './pressable.js'
import type { PressState } from './pressable.js'

const isWeb = Platform.OS === 'web'

export interface ComboboxOption {
  value: string
  label: string
  disabled?: boolean
}

export type ComboboxOptionState = PressState & { selected: boolean; active: boolean }

export interface ComboboxProps {
  options: readonly ComboboxOption[]
  accessibilityLabel: string
  value?: string | null
  defaultValue?: string | null
  onValueChange?: (value: string | null) => void
  disabled?: boolean
  placeholder?: string
  placeholderTextColor?: string
  noResultsText?: string
  filterOption?: (option: ComboboxOption, query: string) => boolean
  style?: StyleProp<ViewStyle>
  inputStyle?: StyleProp<TextStyle>
  listStyle?: StyleProp<ViewStyle>
  optionStyle?: StyleProp<ViewStyle> | ((state: ComboboxOptionState) => StyleProp<ViewStyle>)
  textStyle?: StyleProp<TextStyle>
  renderOption?: (option: ComboboxOption, state: ComboboxOptionState) => ReactNode
}

export function Combobox({
  options, accessibilityLabel, value, defaultValue = null, onValueChange, disabled = false,
  placeholder, placeholderTextColor, noResultsText = 'No results', filterOption,
  style, inputStyle, listStyle, optionStyle, textStyle, renderOption,
}: ComboboxProps) {
  const [selectedValue, setSelectedValue] = useControllableState(value, defaultValue, onValueChange)
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState<string | null>(null)
  const [activeValue, setActiveValue] = useState<string | null>(null)
  const input = useRef<ComponentRef<typeof TextInput>>(null)
  const listId = useId() + '-list'
  const visible = open && !disabled
  const label = options.find((option) => option.value === selectedValue)?.label ?? ''
  const query = draft?.trim() ?? ''
  const normalizedQuery = query.toLocaleLowerCase()
  const matches = visible && query ? options.filter((option) => filterOption
    ? filterOption(option, query)
    : option.label.toLocaleLowerCase().includes(normalizedQuery)) : options
  const expanded = visible && matches.length > 0
  const activeIndex = expanded && activeValue !== null
    ? matches.findIndex((option) => !option.disabled && option.value === activeValue) : -1
  const optionId = (index: number) => `${listId}-${index}`
  const activeId = activeIndex < 0 ? undefined : optionId(activeIndex)
  const empty = visible && !expanded

  const close = () => {
    setOpen(false)
    setDraft(null)
    setActiveValue(null)
  }

  useEffect(() => {
    if (disabled) close()
  }, [disabled])

  useEffect(() => {
    if (Platform.OS !== 'android' || !visible) return
    const subscription = Keyboard.addListener('keyboardDidHide', () => input.current?.blur())
    return () => subscription.remove()
  }, [visible])

  useEffect(() => {
    if (!isWeb || !activeId) return
    const list = document.getElementById(listId)
    const option = document.getElementById(activeId)
    if (!list || !option) return
    const listBounds = list.getBoundingClientRect()
    const optionBounds = option.getBoundingClientRect()
    if (optionBounds.top < listBounds.top) list.scrollTop += optionBounds.top - listBounds.top
    if (optionBounds.bottom > listBounds.bottom) list.scrollTop += optionBounds.bottom - listBounds.bottom
  }, [activeId, listId])

  const choose = (option: ComboboxOption) => {
    if (disabled || option.disabled) return
    setSelectedValue(option.value)
    close()
    if (!isWeb) input.current?.blur()
  }

  const show = () => { if (!disabled) setOpen(true) }

  const onInputKeyDown: NonNullable<ViewProps['onKeyDown']> = (event) => {
    const { key, shiftKey, altKey, ctrlKey, metaKey, isComposing } = event.nativeEvent
    if (disabled || shiftKey || altKey || ctrlKey || metaKey || isComposing) return
    if (key === 'Escape' && visible) {
      event.preventDefault()
      event.stopPropagation()
      close()
    } else if (key === 'Enter' && activeIndex >= 0) {
      event.preventDefault()
      choose(matches[activeIndex])
    } else if (key === 'ArrowDown' || key === 'ArrowUp') {
      const enabled = matches.filter((option) => !option.disabled)
      if (!enabled.length) return
      event.preventDefault()
      show()
      const current = enabled.findIndex((option) => option.value === activeValue)
      const next = key === 'ArrowDown' ? Math.min(current + 1, enabled.length - 1)
        : current < 0 ? enabled.length - 1 : Math.max(current - 1, 0)
      setActiveValue(enabled[next].value)
    } else if (key === 'Home' || key === 'End' || key === 'ArrowLeft' || key === 'ArrowRight') {
      setActiveValue(null)
    }
  }

  return (
    <View style={style}>
      <TextInput
        ref={input}
        accessibilityLabel={accessibilityLabel}
        accessibilityState={{ disabled, expanded }}
        {...(isWeb ? {
          role: 'combobox' as const, disabled, 'aria-autocomplete': 'list', 'aria-expanded': expanded,
          'aria-controls': expanded ? listId : undefined, 'aria-activedescendant': activeId,
          onKeyDownCapture: onInputKeyDown, onClick: show,
        } : {})}
        editable={!disabled}
        value={visible ? draft ?? label : label}
        placeholder={placeholder}
        placeholderTextColor={placeholderTextColor}
        style={[styles.input, inputStyle]}
        autoComplete="off"
        autoCorrect={false}
        selectTextOnFocus
        onFocus={show}
        onBlur={close}
        onChangeText={(text) => { setDraft(text); setActiveValue(null); show() }}
      />
      {expanded ? (
        <ScrollView
          nativeID={listId}
          accessibilityLabel={accessibilityLabel}
          accessibilityRole={isWeb ? 'listbox' : 'radiogroup'}
          tabIndex={isWeb ? -1 : undefined}
          keyboardShouldPersistTaps="handled"
          nestedScrollEnabled
          style={[styles.list, listStyle]}
        >
          {matches.map((option, index) => {
            const selected = option.value === selectedValue
            const active = index === activeIndex
            const getState = (state: PressState): ComboboxOptionState => ({ ...state, selected, active })
            return (
              <Pressable
                key={option.value}
                nativeID={optionId(index)}
                accessibilityLabel={option.label}
                accessibilityRole={isWeb ? 'option' : 'radio'}
                accessibilityState={isWeb ? { selected: activeId ? active : selected } : { checked: selected }}
                tabIndex={isWeb ? -1 : undefined}
                // Keep focus in the input until the pointer selection is committed.
                {...(isWeb ? { onMouseDown: (event: { preventDefault(): void }) => event.preventDefault() } : {})}
                disabled={option.disabled}
                onPress={() => choose(option)}
                style={(state) => [
                  styles.row, typeof optionStyle === 'function' ? optionStyle(getState(state)) : optionStyle,
                  isWeb && option.disabled && styles.disabledRow,
                ]}
              >
                {(state) => renderOption ? renderOption(option, getState(state)) : <Text style={textStyle}>{option.label}</Text>}
              </Pressable>
            )
          })}
        </ScrollView>
      ) : null}
      {(isWeb || empty) ? (
        <Text
          accessibilityLiveRegion="polite"
          style={empty ? [styles.row, textStyle] : undefined}
        >{empty ? noResultsText : ''}</Text>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  input: { minHeight: 44 },
  list: { maxHeight: 220, flexGrow: 0 },
  row: { minHeight: 44, justifyContent: 'center' },
  disabledRow: { pointerEvents: 'auto' },
})
