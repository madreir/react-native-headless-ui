import { useEffect, useId, useRef, useState } from 'react'
import type { ComponentRef, ReactNode } from 'react'
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native'
import type { StyleProp, TextStyle, ViewProps, ViewStyle } from 'react-native'
import { Dialog, DialogBackdrop, DialogClose } from './dialog.js'
import { useControllableState } from './internal/state.js'
import type { StateAnimation } from './internal/animation.js'
import { StatefulPressable } from './pressable.js'
import type { PressState } from './pressable.js'
import { createPart } from './internal/parts.js'

const ValuePart = createPart('Select.value', 'Text', Text)
const WebBackdropPart = createPart('Select.webBackdrop', 'View', View)
const ContentPart = createPart('Select.content', 'View', View)
const ListPart = createPart('Select.list', 'ScrollView', ScrollView)
const OptionLabelPart = createPart('Select.optionLabel', 'Text', Text)
const CancelLabelPart = createPart('Select.cancelLabel', 'Text', Text)

const isWeb = Platform.OS === 'web'

export interface SelectOption {
  value: string
  label: string
  disabled?: boolean
}

export type SelectTriggerState<Option extends SelectOption = SelectOption> = PressState & { open: boolean; option: Option | undefined }
export type SelectOptionState = PressState & { selected: boolean; active: boolean }

export interface SelectOptions<Option extends SelectOption = SelectOption> {
  options: readonly Option[]
  accessibilityLabel: string
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  value?: string | null
  defaultValue?: string | null
  onValueChange?: (value: string | null) => void
  disabled?: boolean
  placeholder?: string
}

export interface SelectProps<Option extends SelectOption = SelectOption> extends SelectOptions<Option> {
  animation?: StateAnimation<SelectTriggerState<Option>>
  optionAnimation?: (option: Option) => StateAnimation<SelectOptionState> | undefined
  testID?: string
  cancelLabel?: string
  triggerStyle?: StyleProp<ViewStyle> | ((state: SelectTriggerState<Option>) => StyleProp<ViewStyle>)
  optionStyle?: StyleProp<ViewStyle> | ((state: SelectOptionState) => StyleProp<ViewStyle>)
  contentStyle?: StyleProp<ViewStyle>
  backdropStyle?: StyleProp<ViewStyle>
  cancelStyle?: StyleProp<ViewStyle>
  textStyle?: StyleProp<TextStyle>
  renderValue?: (state: SelectTriggerState<Option>) => ReactNode
  renderOption?: (option: Option, state: SelectOptionState) => ReactNode
}

export function useSelect<Option extends SelectOption>({
  options, accessibilityLabel, value, defaultValue = null, onValueChange, disabled,
  open: openProp, defaultOpen = false, onOpenChange, placeholder = 'Select an option',
}: SelectOptions<Option>) {
  const [current, setValue] = useControllableState(value, defaultValue, onValueChange)
  const [open, setOpen] = useControllableState(openProp, defaultOpen, onOpenChange)
  const unavailable = Boolean(disabled || !options.some((option) => !option.disabled))
  const visible = open && !unavailable
  const selected = options.find((option) => option.value === current)
  const label = selected?.label ?? placeholder
  const close = () => setOpen(false)
  const show = () => { if (!unavailable) setOpen(true) }
  useEffect(() => {
    if (unavailable && open) setOpen(false)
  }, [unavailable, open, setOpen])

  const triggerProps = {
    accessibilityRole: 'button',
    accessibilityLabel: `${accessibilityLabel}, ${label}`,
    accessibilityState: { expanded: visible },
    disabled: unavailable,
    onPress: show,
  } as const
  const optionProps = (option: Option) => ({
    accessibilityLabel: option.label,
    accessibilityRole: 'radio',
    accessibilityState: { checked: option.value === current },
    disabled: unavailable || Boolean(option.disabled),
    onPress: () => {
      if (unavailable || option.disabled) return
      setValue(option.value)
      close()
    },
  } as const)
  return { value: current, selected, label, open: visible, close, show, triggerProps, optionProps }
}

export function Select<Option extends SelectOption>({
  options, accessibilityLabel, testID, value, defaultValue, onValueChange, disabled,
  open, defaultOpen, onOpenChange, placeholder, cancelLabel = 'Cancel', triggerStyle, optionStyle,
  contentStyle, backdropStyle, cancelStyle, textStyle, renderValue, renderOption, animation, optionAnimation,
}: SelectProps<Option>) {
  const selection = useSelect({ options, accessibilityLabel, value, defaultValue, onValueChange, disabled,
    open, defaultOpen, onOpenChange, placeholder })
  const { open: visible, close, label, selected: selectedOption, optionProps } = selection
  const [activeValue, setActiveValue] = useState<string | null>(null)
  const list = useRef<ComponentRef<typeof ScrollView>>(null)
  const search = useRef({ text: '', time: 0 })
  const id = useId()
  const dialogId = id + '-dialog'
  const enabled = isWeb ? options.filter((option) => !option.disabled) : []
  const Part = animation?.hosts.View ?? View
  const List = animation?.hosts.ScrollView ?? ScrollView
  const Label = animation?.hosts.Text ?? Text
  const active = enabled.find((option) => option.value === activeValue)
    ?? enabled.find((option) => option === selectedOption) ?? enabled[0]
  const optionId = (index: number) => id + '-option-' + index
  const activeId = active ? optionId(options.indexOf(active)) : undefined

  useEffect(() => {
    if (isWeb && visible && activeId) document.getElementById(activeId)?.scrollIntoView({ block: 'nearest' })
  }, [visible, activeId])

  const show = () => {
    setActiveValue(selection.value)
    search.current = { text: '', time: 0 }
    selection.show()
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
      case ' ': optionProps(active).onPress(); break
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

  const triggerState = (state: PressState): SelectTriggerState<Option> => ({ ...state, open: visible, option: selectedOption })

  return (
    <>
      <StatefulPressable part="Select.trigger"
        testID={testID}
        animation={animation}
        getState={triggerState}
        {...selection.triggerProps}
        {...(isWeb ? { 'aria-haspopup': 'dialog', 'aria-controls': visible ? dialogId : undefined } : {})}
        onPress={show}
        style={triggerStyle}
      >
        {(state) => renderValue ? renderValue(state) : <ValuePart host={Label} style={textStyle}>{label}</ValuePart>}
      </StatefulPressable>
      {visible ? (
        <Dialog open nativeID={dialogId} accessibilityLabel={accessibilityLabel} containerStyle={styles.center}
          onOpenChange={close}>
          {isWeb
            ? <WebBackdropPart host={Part} aria-hidden style={[StyleSheet.absoluteFill, backdropStyle]} {...{ onClick: close }} />
            : <DialogBackdrop importantForAccessibility="no" style={backdropStyle} animatedHost={animation?.hosts.Pressable} />}
          <ContentPart host={Part} accessibilityViewIsModal onAccessibilityEscape={close} style={[styles.content, contentStyle]}>
            <ListPart host={List}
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
                const optionBinding = optionAnimation?.(option)
                const OptionLabel = optionBinding?.hosts.Text ?? Label
                return (
                  <StatefulPressable part="Select.option"
                    animation={optionBinding}
                    animatedHost={animation?.hosts.Pressable}
                    getState={getState}
                    key={option.value}
                    nativeID={optionId(index)}
                    {...optionProps(option)}
                    {...(isWeb ? { accessibilityRole: 'option', accessibilityState: { selected } } as const : {})}
                    tabIndex={isWeb ? -1 : undefined}
                    onLayout={!isWeb && selected ? ({ nativeEvent }) => {
                      list.current?.scrollTo({ y: nativeEvent.layout.y, animated: false })
                    } : undefined}
                    style={(state) => [styles.row, typeof optionStyle === 'function' ? optionStyle(state) : optionStyle]}
                  >
                    {(state) => renderOption ? renderOption(option, state) : <OptionLabelPart host={OptionLabel} style={textStyle}>{option.label}</OptionLabelPart>}
                  </StatefulPressable>
                )
              })}
            </ListPart>
            <DialogClose style={[styles.row, cancelStyle]} animatedHost={animation?.hosts.Pressable}><CancelLabelPart host={Label} style={textStyle}>{cancelLabel}</CancelLabelPart></DialogClose>
          </ContentPart>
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
