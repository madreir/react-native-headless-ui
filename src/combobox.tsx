import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { ComponentProps, ComponentRef, MouseEvent, ReactNode } from 'react'
import { Keyboard, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import type { StyleProp, TextInputProps, TextStyle, ViewStyle } from 'react-native'
import { isDisabled, useControllableState } from './internal/state.js'
import { useAnimationState } from './internal/animation.js'
import type { StateAnimation } from './internal/animation.js'
import { StatefulPressable } from './pressable.js'
import type { PressState } from './pressable.js'
import { createPart } from './internal/parts.js'

const RootPart = createPart('Combobox.root', 'View', View)
const InputPart = createPart('Combobox.input', 'TextInput', TextInput)
const ListPart = createPart('Combobox.list', 'ScrollView', ScrollView)
const OptionLabelPart = createPart('Combobox.optionLabel', 'Text', Text)
const EmptyPart = createPart('Combobox.empty', 'Text', Text)

const isWeb = Platform.OS === 'web'

export interface ComboboxOption {
  value: string
  label: string
  disabled?: boolean
}

export type ComboboxOptionState = PressState & { selected: boolean; active: boolean }

export interface ComboboxState {
  value: string | null
  query: string
  open: boolean
  expanded: boolean
  focused: boolean
  disabled: boolean
}

export interface ComboboxOptions<Option extends ComboboxOption = ComboboxOption> {
  options: readonly Option[]
  accessibilityLabel: string
  testID?: string
  inputProps?: Omit<ComponentProps<typeof TextInput>, 'value' | 'defaultValue' | 'ref' | 'editable' | 'readOnly' | 'style'>
  query?: string
  onQueryChange?: (query: string) => void
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  busy?: boolean
  value?: string | null
  defaultValue?: string | null
  onValueChange?: (value: string | null) => void
  disabled?: boolean
  placeholder?: string
  placeholderTextColor?: string
  filterOption?: (option: Option, query: string) => boolean
}

export interface ComboboxProps<Option extends ComboboxOption = ComboboxOption> extends ComboboxOptions<Option> {
  animation?: StateAnimation<ComboboxState>
  optionAnimation?: (option: Option) => StateAnimation<ComboboxOptionState> | undefined
  renderEmpty?: (query: string) => ReactNode
  noResultsText?: string
  style?: StyleProp<ViewStyle>
  inputStyle?: StyleProp<TextStyle>
  listStyle?: StyleProp<ViewStyle>
  optionStyle?: StyleProp<ViewStyle> | ((state: ComboboxOptionState) => StyleProp<ViewStyle>)
  textStyle?: StyleProp<TextStyle>
  renderOption?: (option: Option, state: ComboboxOptionState) => ReactNode
}

export type ComboboxInputProps = ComponentProps<typeof TextInput> & {
  value: string
  onChangeText: (text: string) => void
}

export function useCombobox<Option extends ComboboxOption>({
  options, accessibilityLabel, testID, inputProps, query: controlledQuery, onQueryChange,
  open: controlledOpen, defaultOpen = false, onOpenChange,
  busy = false, value, defaultValue = null, onValueChange, disabled: disabledProp,
  placeholder, placeholderTextColor, filterOption,
}: ComboboxOptions<Option>) {
  const disabled = disabledProp ?? isDisabled(inputProps ?? {})
  const [selectedValue, setSelectedValue] = useControllableState(value, defaultValue, onValueChange)
  const [open, setOpen] = useControllableState(controlledOpen, defaultOpen, onOpenChange)
  const [focused, setFocused] = useState(false)
  const [draft, setDraft] = useState<string | null>(null)
  const input = useRef<ComponentRef<typeof TextInput>>(null)
  const visible = open && !disabled
  const selected = useMemo(() => options.find((option) => option.value === selectedValue), [options, selectedValue])
  const text = controlledQuery ?? draft
  const query = text?.trim() ?? ''
  const rows = useMemo(() => {
    if (!visible || busy) return []
    if (!query) return options
    const normalized = query.toLocaleLowerCase()
    return options.filter((option) => filterOption
      ? filterOption(option, query) : option.label.toLocaleLowerCase().includes(normalized))
  }, [visible, busy, query, options, filterOption])
  const expanded = rows.length > 0
  const show = () => { if (!disabled) setOpen(true) }
  const close = () => setOpen(false)

  useLayoutEffect(() => {
    if (!visible) setDraft(null)
    if (disabled && open) {
      input.current?.blur()
      setOpen(false)
    }
  }, [disabled, open, visible, setOpen])

  useEffect(() => {
    if (Platform.OS !== 'android' || !visible) return
    const subscription = Keyboard.addListener('keyboardDidHide', () => input.current?.blur())
    return () => subscription.remove()
  }, [visible])

  const field: ComboboxInputProps = {
    ref: input, autoComplete: 'off', autoCorrect: false, selectTextOnFocus: true,
    ...inputProps,
    testID: testID ?? inputProps?.testID,
    accessibilityLabel,
    accessibilityState: {
      ...inputProps?.accessibilityState, disabled, expanded, busy: busy || !!inputProps?.accessibilityState?.busy,
    },
    editable: !disabled,
    value: (visible ? text : null) ?? selected?.label ?? '',
    placeholder: placeholder ?? inputProps?.placeholder,
    placeholderTextColor: placeholderTextColor ?? inputProps?.placeholderTextColor,
    onFocus: (event) => { setFocused(true); show(); inputProps?.onFocus?.(event) },
    onBlur: (event) => { setFocused(false); close(); inputProps?.onBlur?.(event) },
    onChangeText: (next) => {
      if (disabled) return
      if (controlledQuery === undefined) setDraft(next)
      show()
      onQueryChange?.(next)
      inputProps?.onChangeText?.(next)
    },
  }
  const optionProps = (option: Option) => {
    const locked = !visible || busy || Boolean(option.disabled)
    return {
      accessibilityLabel: option.label, accessibilityRole: 'radio',
      accessibilityState: { checked: option.value === selectedValue },
      disabled: locked,
      onPress: () => {
        if (locked) return
        setSelectedValue(option.value)
        close()
        if (!isWeb) input.current?.blur()
      },
    } as const
  }
  return {
    value: selectedValue, query: text ?? '', selected, open: visible, expanded, focused,
    busy, disabled, empty: visible && !expanded && !busy, rows, inputProps: field, optionProps, show, close,
  }
}

export function Combobox<Option extends ComboboxOption>({
  noResultsText = 'No results', renderEmpty, style, inputStyle, listStyle, optionStyle, textStyle,
  renderOption, animation, optionAnimation, ...props
}: ComboboxProps<Option>) {
  const combo = useCombobox(props)
  const { open: visible, expanded, focused, disabled, value: selectedValue, busy, query, empty, close, show } = combo
  const [activeValue, setActiveValue] = useState<string | null>(null)
  const listId = useId() + '-list'
  const matches = visible ? combo.rows : props.options
  const activeIndex = expanded && activeValue !== null
    ? matches.findIndex((option) => !option.disabled && option.value === activeValue) : -1
  const optionId = (index: number) => `${listId}-${index}`
  const activeId = activeIndex < 0 ? undefined : optionId(activeIndex)
  useAnimationState(animation, { value: selectedValue, query, open: visible, expanded, focused, disabled })
  const Root = animation?.hosts.View ?? View
  const Input = animation?.hosts.TextInput ?? TextInput
  const List = animation?.hosts.ScrollView ?? ScrollView
  const Label = animation?.hosts.Text ?? Text

  // A new keystroke can reopen the list before a passive reset is committed.
  useLayoutEffect(() => { if (!visible) setActiveValue(null) }, [visible])
  useLayoutEffect(() => { setActiveValue(null) }, [query])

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

  const onInputKeyDown: NonNullable<TextInputProps['onKeyDownCapture']> = (event) => {
    const { key, shiftKey, altKey, ctrlKey, metaKey, isComposing, keyCode } = event.nativeEvent as KeyboardEvent
    if (disabled || shiftKey || altKey || ctrlKey || metaKey || isComposing || keyCode === 229) return
    if (key === 'Escape' && visible) {
      event.preventDefault()
      event.stopPropagation()
      close()
    } else if (key === 'Enter' && activeIndex >= 0) {
      event.preventDefault()
      combo.optionProps(matches[activeIndex]).onPress()
    } else if (key === 'ArrowDown' || key === 'ArrowUp') {
      const enabled = busy ? [] : matches.filter((option) => !option.disabled)
      if (!enabled.length) return
      event.preventDefault()
      show()
      const current = visible ? enabled.findIndex((option) => option.value === activeValue) : -1
      const next = key === 'ArrowDown' ? Math.min(current + 1, enabled.length - 1)
        : current < 0 ? enabled.length - 1 : Math.max(current - 1, 0)
      setActiveValue(enabled[next].value)
    } else if (key === 'Home' || key === 'End' || key === 'ArrowLeft' || key === 'ArrowRight') {
      setActiveValue(null)
    }
  }

  return (
    <RootPart host={Root} style={style}>
      <InputPart host={Input}
        {...combo.inputProps}
        {...(isWeb ? {
          role: 'combobox' as const, disabled, 'aria-autocomplete': 'list', 'aria-expanded': expanded,
          'aria-controls': expanded ? listId : undefined, 'aria-activedescendant': activeId,
          onKeyDownCapture: onInputKeyDown, onClick: show,
        } : {})}
        style={[styles.input, inputStyle]}
      />
      {expanded ? (
        <ListPart host={List}
          nativeID={listId}
          accessibilityLabel={props.accessibilityLabel}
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
            const optionBinding = optionAnimation?.(option)
            const OptionLabel = optionBinding?.hosts.Text ?? Label
            return (
              <StatefulPressable part="Combobox.option"
                animation={optionBinding}
                animatedHost={animation?.hosts.Pressable}
                getState={getState}
                key={option.value}
                nativeID={optionId(index)}
                {...combo.optionProps(option)}
                {...(isWeb ? { accessibilityRole: 'option', accessibilityState: { selected: activeId ? active : selected } } as const : {})}
                tabIndex={isWeb ? -1 : undefined}
                // Keep focus in the input until the pointer selection is committed.
                {...(isWeb ? { onMouseDown: (event: MouseEvent) => event.preventDefault() } : {})}
                style={(state) => [
                  styles.row, typeof optionStyle === 'function' ? optionStyle(state) : optionStyle,
                  isWeb && option.disabled && styles.disabledRow,
                ]}
              >
                {(state) => renderOption ? renderOption(option, state) : <OptionLabelPart host={OptionLabel} style={textStyle}>{option.label}</OptionLabelPart>}
              </StatefulPressable>
            )
          })}
        </ListPart>
      ) : null}
      {renderEmpty ? (empty ? renderEmpty(query.trim()) : null) : (isWeb || empty) ? (
        <EmptyPart host={Label}
          accessibilityLiveRegion="polite"
          style={empty ? [styles.row, textStyle] : undefined}
        >{empty ? noResultsText : ''}</EmptyPart>
      ) : null}
    </RootPart>
  )
}

const styles = StyleSheet.create({
  input: { minHeight: 44 },
  list: { maxHeight: 220, flexGrow: 0 },
  row: { minHeight: 44, justifyContent: 'center' },
  disabledRow: { pointerEvents: 'auto' },
})
