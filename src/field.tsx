import { useId, useState } from 'react'
import type { ComponentProps } from 'react'
import { Platform, Text, TextInput, View } from 'react-native'
import type { StyleProp, TextStyle, ViewStyle } from 'react-native'
import { useAnimationState } from './internal/animation.js'
import type { StateAnimation } from './internal/animation.js'
import { isInputLocked } from './internal/state.js'
import { createPart } from './internal/parts.js'

const RootPart = createPart('Field.root', 'View', View)
const LabelPart = createPart('Field.label', 'Text', Text)
const InputPart = createPart('Field.input', 'TextInput', TextInput)
const DescriptionPart = createPart('Field.description', 'Text', Text)
const ErrorPart = createPart('Field.error', 'Text', Text)

export interface FieldState {
  value: string
  focused: boolean
  invalid: boolean
  disabled: boolean
}

export interface FieldOptions {
  label: string
  description?: string
  error?: string
  inputProps?: ComponentProps<typeof TextInput>
}

export interface FieldProps extends FieldOptions {
  animation?: StateAnimation<FieldState>
  style?: StyleProp<ViewStyle>
  labelStyle?: StyleProp<TextStyle>
  descriptionStyle?: StyleProp<TextStyle>
  errorStyle?: StyleProp<TextStyle>
  renderInput?: (props: ComponentProps<typeof TextInput>) => React.ReactNode
  renderLabel?: (props: ComponentProps<typeof Text>) => React.ReactNode
  renderError?: (props: ComponentProps<typeof Text>) => React.ReactNode
}

export interface FieldBindings extends FieldState {
  inputProps: ComponentProps<typeof TextInput>
  labelProps: { nativeID: string; children: string }
  descriptionProps: { nativeID: string; children?: string }
  errorProps: {
    nativeID: string
    accessibilityRole: 'alert'
    accessibilityLiveRegion: 'polite'
    children?: string
  }
}

export function useField({ label, description, error, inputProps }: FieldOptions): FieldBindings {
  const id = useId()
  const [text, setText] = useState(inputProps?.defaultValue ?? '')
  const [focused, setFocused] = useState(false)
  const disabled = isInputLocked(inputProps)
  const labelId = id + '-label'
  const descriptionId = id + '-description'
  const errorId = id + '-error'
  const describedBy = [description && descriptionId, error && errorId].filter(Boolean).join(' ')
  const props: ComponentProps<typeof TextInput> = {
    accessibilityHint: [description, error].filter(Boolean).join('. ') || undefined,
    ...(Platform.OS === 'android' ? { accessibilityLabelledBy: labelId } : { accessibilityLabel: label }),
    ...(Platform.OS === 'web'
      ? { 'aria-labelledby': labelId, 'aria-describedby': describedBy || undefined, 'aria-invalid': Boolean(error) }
      : {}),
    ...inputProps,
    ...(disabled && { editable: false, readOnly: true }),
    onChangeText: (value) => {
      if (disabled) return
      if (inputProps?.value === undefined) setText(value)
      inputProps?.onChangeText?.(value)
    },
    onFocus: (event) => { setFocused(true); inputProps?.onFocus?.(event) },
    onBlur: (event) => { setFocused(false); inputProps?.onBlur?.(event) },
  }

  const state: FieldState = { value: inputProps?.value ?? text, focused, invalid: Boolean(error), disabled }
  return {
    ...state, inputProps: props,
    labelProps: { nativeID: labelId, children: label },
    descriptionProps: { nativeID: descriptionId, children: description },
    errorProps: {
      nativeID: errorId, accessibilityRole: 'alert' as const,
      accessibilityLiveRegion: 'polite' as const, children: error,
    },
  }
}

export function Field({
  style, labelStyle, descriptionStyle, errorStyle, renderInput, renderLabel, renderError, animation, ...options
}: FieldProps) {
  const field = useField(options)
  const { value, focused, invalid, disabled } = field
  useAnimationState(animation, { value, focused, invalid, disabled })
  const Root = animation?.hosts.View ?? View
  const Label = animation?.hosts.Text ?? Text
  const Input = animation?.hosts.TextInput ?? TextInput
  const labelProps = { ...field.labelProps, style: labelStyle }
  const errorProps = { ...field.errorProps, style: errorStyle }
  return (
    <RootPart host={Root} style={style}>
      {renderLabel ? renderLabel(labelProps) : <LabelPart host={Label} {...labelProps} />}
      {renderInput ? renderInput(field.inputProps) : <InputPart host={Input} {...field.inputProps} />}
      {options.description ? <DescriptionPart host={Label} {...field.descriptionProps} style={descriptionStyle} /> : null}
      {invalid ? (renderError ? renderError(errorProps) : <ErrorPart host={Label} {...errorProps} />) : null}
    </RootPart>
  )
}
