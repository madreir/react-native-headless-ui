import { useState } from 'react'
import type { ComponentProps, ReactNode } from 'react'
import { Platform, StyleSheet, Text, TextInput, View } from 'react-native'
import type { StyleProp, TextStyle, ViewStyle } from 'react-native'
import { codeLength, normalizeCode } from './internal/code.js'
import type { CodeType } from './internal/code.js'
import { isInputLocked, useControllableState } from './internal/state.js'
import { createPart } from './internal/parts.js'

const RootPart = createPart('OtpInput.root', 'View', View)
const SlotPart = createPart('OtpInput.slot', 'View', View)
const CharacterPart = createPart('OtpInput.character', 'Text', Text)
const InputPart = createPart('OtpInput.input', 'TextInput', TextInput)

export interface OtpSlotState {
  index: number
  character: string
  filled: boolean
  active: boolean
  focused: boolean
  disabled: boolean
}

export interface OtpInputProps extends Omit<ComponentProps<typeof TextInput>,
  'style' | 'value' | 'defaultValue' | 'onChangeText' | 'maxLength' | 'children' | 'multiline'> {
  accessibilityLabel: string
  length?: number
  type?: CodeType
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  onComplete?: (value: string) => void
  disabled?: boolean
  style?: StyleProp<ViewStyle>
  slotStyle?: StyleProp<ViewStyle> | ((state: OtpSlotState) => StyleProp<ViewStyle>)
  textStyle?: StyleProp<TextStyle>
  renderSlot?: (state: OtpSlotState) => ReactNode
}

export function OtpInput({
  length = 6, type = 'numeric', value, defaultValue = '', onValueChange, onComplete,
  disabled, style, slotStyle, textStyle, renderSlot, onFocus, onBlur, secureTextEntry,
  onSelectionChange, ...props
}: OtpInputProps) {
  const size = codeLength(length)
  const [raw, setRaw] = useControllableState(value, defaultValue, onValueChange)
  const code = normalizeCode(raw, size, type)
  const [focused, setFocused] = useState(false)
  const [caret, setCaret] = useState<number | null>(null)
  const cursor = props.selection?.start ?? caret ?? code.length
  const locked = isInputLocked(props, disabled)
  const update = (text: string) => {
    const next = normalizeCode(text, size, type)
    if (locked || next === code) return
    setCaret(null)
    setRaw(next)
    if (next.length === size) onComplete?.(next)
  }

  return (
    <RootPart style={[{ flexDirection: 'row', direction: 'ltr' }, style]}>
      {Array.from({ length: size }, (_, index) => {
        const filled = index < code.length
        const state = {
          index, filled, character: filled && secureTextEntry ? '•' : code[index] ?? '',
          active: focused && !locked && index === Math.min(Math.max(0, cursor), code.length, size - 1),
          focused, disabled: locked,
        }
        return (
          <SlotPart
            key={index} accessible={false} importantForAccessibility="no-hide-descendants"
            accessibilityElementsHidden pointerEvents="none"
            style={typeof slotStyle === 'function' ? slotStyle(state) : slotStyle}
          >
            {renderSlot ? renderSlot(state) : <CharacterPart style={textStyle}>{state.character}</CharacterPart>}
          </SlotPart>
        )
      })}
      <InputPart
        autoComplete={Platform.OS === 'android' ? 'sms-otp' : 'one-time-code'}
        keyboardType={type === 'numeric' ? 'number-pad' : 'default'}
        autoCapitalize="characters" autoCorrect={false} caretHidden
        {...props}
        secureTextEntry={secureTextEntry}
        editable={!locked} readOnly={locked}
        accessibilityState={{ ...props.accessibilityState, disabled: locked }}
        style={[StyleSheet.absoluteFill, { color: 'transparent', backgroundColor: 'transparent' }]}
        selectionColor="transparent"
        value={code}
        onChangeText={update}
        onSelectionChange={(event) => {
          setCaret(event.nativeEvent.selection.start)
          onSelectionChange?.(event)
        }}
        onFocus={(event) => { setFocused(true); onFocus?.(event) }}
        onBlur={(event) => { setFocused(false); setCaret(null); onBlur?.(event) }}
      />
    </RootPart>
  )
}
