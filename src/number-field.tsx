import { useEffect, useRef, useState } from 'react'
import type { ComponentProps } from 'react'
import { Text, TextInput, View } from 'react-native'
import type { ViewProps } from 'react-native'
import { StatefulPressable } from './pressable.js'
import type { PressableProps, PressState } from './pressable.js'
import { isDisabled, isInputLocked, useControllableState } from './internal/state.js'
import { numberBounds } from './internal/geometry.js'
import { incrementNumber, normalizeNumber, parseNumber } from './internal/number-field.js'
import { createPart } from './internal/parts.js'

const ButtonLabelPart = createPart('NumberField.buttonLabel', 'Text', Text)
const RootPart = createPart('NumberField.root', 'View', View)
const InputPart = createPart('NumberField.input', 'TextInput', TextInput)

export type NumberButtonState = PressState & { direction: 'increment' | 'decrement'; value: number }
export interface NumberFieldProps extends Omit<ViewProps, 'children'> {
  accessibilityLabel: string
  value?: number
  defaultValue?: number
  onValueChange?: (value: number) => void
  min?: number
  max?: number
  step?: number
  disabled?: boolean
  format?: (value: number) => string
  parse?: (draft: string) => number | null
  incrementLabel?: string
  decrementLabel?: string
  inputProps?: Omit<ComponentProps<typeof TextInput>, 'value' | 'defaultValue'>
  buttonStyle?: PressableProps<NumberButtonState>['style']
  renderButton?: PressableProps<NumberButtonState>['children']
}

export function NumberField({
  accessibilityLabel, value, defaultValue = 0, onValueChange, min = -Number.MAX_SAFE_INTEGER,
  max = Number.MAX_SAFE_INTEGER, step = 1, disabled: disabledProp, format = String, parse = parseNumber,
  incrementLabel = 'Increase', decrementLabel = 'Decrease', inputProps, buttonStyle, renderButton, style, ...props
}: NumberFieldProps) {
  const { low, high } = numberBounds(min, max, Number.MIN_SAFE_INTEGER, Number.MAX_SAFE_INTEGER)
  const [raw, setValue] = useControllableState(value, defaultValue, onValueChange)
  const current = normalizeNumber(raw, low, high)
  const disabled = disabledProp ?? isDisabled(props)
  const inputLocked = disabled || isInputLocked(inputProps)
  const [draft, setDraft] = useState<string | null>(null)
  const draftRef = useRef<string | null>(null)
  const edit = (next: string | null) => {
    draftRef.current = next
    setDraft(next)
  }
  useEffect(() => {
    if (inputLocked) edit(null)
  }, [inputLocked])
  const read = () => {
    const next = draftRef.current == null ? null : parse(draftRef.current)
    return next != null && Number.isFinite(next) ? normalizeNumber(next, low, high) : current
  }
  const commit = () => {
    if (draftRef.current === null || inputLocked) return
    const next = read()
    edit(null)
    if (next !== current) setValue(next)
  }

  const button = (direction: NumberButtonState['direction']) => {
    const increase = direction === 'increment'
    const parsed = draft != null ? parse(draft) : null
    const base = parsed == null || !Number.isFinite(parsed) ? current : normalizeNumber(parsed, low, high)
    return (
      <StatefulPressable part="NumberField.button"
        accessibilityLabel={increase ? incrementLabel : decrementLabel}
        disabled={disabled || !(step > 0) || !Number.isFinite(step) || (increase ? base >= high : base <= low)}
        style={buttonStyle}
        getState={(state) => ({ ...state, direction, value: current })}
        onPress={() => {
          const next = incrementNumber(read(), increase ? step : -step, low, high)
          edit(null)
          if (next !== current) setValue(next)
        }}
      >
        {renderButton ?? <ButtonLabelPart>{increase ? '+' : '−'}</ButtonLabelPart>}
      </StatefulPressable>
    )
  }
  return (
    <RootPart {...props} style={[{ flexDirection: 'row', alignItems: 'center' }, style]}>
      {button('decrement')}
      <InputPart
        keyboardType="decimal-pad" selectTextOnFocus accessibilityLabel={accessibilityLabel} {...inputProps}
        style={[{ flex: 1 }, inputProps?.style]}
        editable={!inputLocked} readOnly={inputLocked}
        accessibilityState={{ ...inputProps?.accessibilityState, disabled: inputLocked }}
        value={draft ?? format(current)}
        onFocus={(event) => {
          if (!inputLocked) edit(String(current))
          inputProps?.onFocus?.(event)
        }}
        onChangeText={(text) => { if (!inputLocked) { edit(text); inputProps?.onChangeText?.(text) } }}
        onSubmitEditing={(event) => { commit(); inputProps?.onSubmitEditing?.(event) }}
        onBlur={(event) => { commit(); inputProps?.onBlur?.(event) }}
      />
      {button('increment')}
    </RootPart>
  )
}
