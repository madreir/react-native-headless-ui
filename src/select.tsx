import { useEffect, useId, useRef, useState } from 'react'
import type { ComponentRef, ReactNode } from 'react'
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native'
import type { StyleProp, TextStyle, ViewProps, ViewStyle } from 'react-native'
import { Dialog, DialogBackdrop, DialogClose } from './dialog.js'
import { useControllableState } from './internal/state.js'
import { Pressable } from './pressable.js'
import type { PressState } from './pressable.js'

const isWeb = Platform.OS === 'web'

export interface SelectOption {
  value: string
  label: string
  disabled?: boolean
}

export type SelectTriggerState = PressState & { open: boolean; option: SelectOption | undefined }
export type SelectOptionState = PressState & { selected: boolean; active: boolean }

export interface SelectProps {
  options: readonly SelectOption[]
  accessibilityLabel: string
  value?: string | null
  defaultValue?: string | null
  onValueChange?: (value: string | null) => void
  disabled?: boolean
  placeholder?: string
  cancelLabel?: string
  triggerStyle?: StyleProp<ViewStyle> | ((state: SelectTriggerState) => StyleProp<ViewStyle>)
  optionStyle?: StyleProp<ViewStyle> | ((state: SelectOptionState) => StyleProp<ViewStyle>)
  contentStyle?: StyleProp<ViewStyle>
  backdropStyle?: StyleProp<ViewStyle>
  cancelStyle?: StyleProp<ViewStyle>
  textStyle?: StyleProp<TextStyle>
  renderValue?: (state: SelectTriggerState) => ReactNode
  renderOption?: (option: SelectOption, state: SelectOptionState) => ReactNode
}

export function Select({
  options, accessibilityLabel, value, defaultValue = null, onValueChange, disabled,
  placeholder = 'Select an option', cancelLabel = 'Cancel', triggerStyle, optionStyle,
  contentStyle, backdropStyle, cancelStyle, textStyle, renderValue, renderOption,
}: SelectProps) {
  const [selectedValue, setSelectedValue] = useControllableState(value, defaultValue, onValueChange)
  const [open, setOpen] = useState(false)
  const [activeValue, setActiveValue] = useState<string | null>(null)
  const list = useRef<ComponentRef<typeof ScrollView>>(null)
  const search = useRef({ text: '', time: 0 })
  const id = useId()
  const dialogId = id + '-dialog'
  const enabled = options.filter((option) => !option.disabled)
  const unavailable = Boolean(disabled || !enabled.length)
  const visible = open && !unavailable
  const selectedOption = options.find((option) => option.value === selectedValue)
  const active = enabled.find((option) => option.value === activeValue)
    ?? enabled.find((option) => option === selectedOption) ?? enabled[0]
  const optionId = (index: number) => id + '-option-' + index
  const activeId = active ? optionId(options.indexOf(active)) : undefined

  useEffect(() => {
    if (unavailable) setOpen(false)
  }, [unavailable])

  useEffect(() => {
    if (isWeb && visible && activeId) document.getElementById(activeId)?.scrollIntoView({ block: 'nearest' })
  }, [visible, activeId])

  const close = () => setOpen(false)
  const show = () => {
    setActiveValue(selectedValue)
    search.current = { text: '', time: 0 }
    setOpen(true)
  }
  const choose = (option: SelectOption) => {
    if (option.disabled) return
    setSelectedValue(option.value)
    close()
  }

  const onListKeyDown: NonNullable<ViewProps['onKeyDown']> = (event) => {
    const { key, altKey, ctrlKey, metaKey, isComposing } = event.nativeEvent
    if (!active || altKey || ctrlKey || metaKey || isComposing) return
    const index = enabled.indexOf(active)
    switch (key) {
      case 'ArrowDown': setActiveValue(enabled[Math.min(index + 1, enabled.length - 1)].value); break
      case 'ArrowUp': setActiveValue(enabled[Math.max(index - 1, 0)].value); break
      case 'Home': setActiveValue(enabled[0].value); break
      case 'End': setActiveValue(enabled[enabled.length - 1].value); break
      case 'Enter':
      case ' ': choose(active); break
      default: {
        if (key.length !== 1) return
        const time = Date.now()
        const previous = time - search.current.time < 700 ? search.current.text : ''
        const character = key.toLocaleLowerCase()
        const repeated = previous === character
        const text = repeated ? character : previous + character
        search.current = { text, time }
        const start = previous && !repeated ? index : index + 1
        const matches = (option: SelectOption) => option.label.toLocaleLowerCase().startsWith(text)
        const match = enabled.slice(start).find(matches) ?? enabled.slice(0, start).find(matches)
        if (match) setActiveValue(match.value)
      }
    }
    event.preventDefault()
  }

  const label = selectedOption?.label ?? placeholder
  const triggerState = (state: PressState): SelectTriggerState => ({ ...state, open: visible, option: selectedOption })

  return (
    <>
      <Pressable
        accessibilityLabel={`${accessibilityLabel}, ${label}`}
        accessibilityState={{ expanded: visible }}
        {...(isWeb ? { 'aria-haspopup': 'dialog', 'aria-controls': visible ? dialogId : undefined } : {})}
        disabled={unavailable}
        onPress={show}
        style={(state) => typeof triggerStyle === 'function' ? triggerStyle(triggerState(state)) : triggerStyle}
      >
        {(state) => renderValue ? renderValue(triggerState(state)) : <Text style={textStyle}>{label}</Text>}
      </Pressable>
      {visible ? (
        <Dialog open nativeID={dialogId} accessibilityLabel={accessibilityLabel} containerStyle={styles.center}
          onOpenChange={close}>
          {isWeb
            ? <View aria-hidden style={[StyleSheet.absoluteFill, backdropStyle]} {...{ onClick: close }} />
            : <DialogBackdrop importantForAccessibility="no" style={backdropStyle} />}
          <View accessibilityViewIsModal onAccessibilityEscape={close} style={[styles.content, contentStyle]}>
            <ScrollView
              ref={list}
              accessibilityLabel={accessibilityLabel}
              accessibilityRole={isWeb ? 'listbox' : 'radiogroup'}
              keyboardShouldPersistTaps="handled"
              {...(isWeb ? {
                tabIndex: 0, 'aria-activedescendant': activeId, onKeyDown: onListKeyDown,
              } as const : {})}
              style={styles.list}
            >
              {options.map((option, index) => {
                const selected = option === selectedOption
                const getState = (state: PressState): SelectOptionState => ({
                  ...state, selected, active: isWeb && option === active,
                })
                return (
                  <Pressable
                    key={option.value}
                    nativeID={optionId(index)}
                    accessibilityLabel={option.label}
                    accessibilityRole={isWeb ? 'option' : 'radio'}
                    accessibilityState={isWeb ? { selected } : { checked: selected }}
                    tabIndex={isWeb ? -1 : undefined}
                    disabled={option.disabled}
                    onLayout={!isWeb && selected ? ({ nativeEvent }) => {
                      list.current?.scrollTo({ y: nativeEvent.layout.y, animated: false })
                    } : undefined}
                    onPress={() => choose(option)}
                    style={(state) => [styles.row, typeof optionStyle === 'function' ? optionStyle(getState(state)) : optionStyle]}
                  >
                    {(state) => renderOption ? renderOption(option, getState(state)) : <Text style={textStyle}>{option.label}</Text>}
                  </Pressable>
                )
              })}
            </ScrollView>
            <DialogClose style={[styles.row, cancelStyle]}><Text style={textStyle}>{cancelLabel}</Text></DialogClose>
          </View>
        </Dialog>
      ) : null}
    </>
  )
}

const styles = StyleSheet.create({
  center: { justifyContent: 'center' },
  content: { width: '90%', maxHeight: '80%', flexShrink: 1 },
  list: { flexGrow: 0, flexShrink: 1 },
  row: { minHeight: 44, justifyContent: 'center' },
})
