import { useEffect, useRef, useState } from 'react'
import type { ComponentProps, ReactNode } from 'react'
import { Text, TextInput, View } from 'react-native'
import type { ViewProps } from 'react-native'
import { Pressable } from './pressable.js'
import type { PressableProps } from './pressable.js'
import { useControllableState } from './internal/state.js'
import { createPart } from './internal/parts.js'

const RootPart = createPart('EditableText.root', 'View', View)
const ValuePart = createPart('EditableText.value', 'Text', Text)
const InputPart = createPart('EditableText.input', 'TextInput', TextInput)
const ErrorPart = createPart('EditableText.error', 'Text', Text)

export interface EditState {
  draft: string
  error: string | null
  save: () => void
  cancel: () => void
}

export interface EditableTextProps extends Omit<ViewProps, 'children'> {
  accessibilityLabel: string
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  onEditingChange?: (editing: boolean) => void
  disabled?: boolean
  placeholder?: string
  commitOnBlur?: boolean
  validate?: (value: string) => string | null | undefined
  inputProps?: Omit<ComponentProps<typeof TextInput>, 'value' | 'defaultValue'>
  displayStyle?: PressableProps['style']
  renderValue?: (value: string) => ReactNode
  renderActions?: (state: EditState) => ReactNode
  renderError?: (error: string) => ReactNode
}

export function EditableText({
  accessibilityLabel, value, defaultValue = '', onValueChange, onEditingChange,
  disabled = false, placeholder, commitOnBlur, validate, inputProps,
  displayStyle, renderValue, renderActions, renderError, ...props
}: EditableTextProps) {
  const [current, setValue] = useControllableState(value, defaultValue, onValueChange)
  const [editing, setEditing] = useControllableState<boolean>(undefined, false, onEditingChange)
  const [draft, setDraft] = useState('')
  const [error, setError] = useState<string | null>(null)
  const active = useRef(false)
  const cancel = () => {
    active.current = false
    setEditing(false)
  }
  useEffect(() => {
    if (disabled) {
      active.current = false
      setEditing(false)
    }
  }, [disabled, setEditing])
  const save = () => {
    if (!active.current || disabled) return
    const issue = validate?.(draft)
    if (issue) {
      setError(issue)
      return
    }
    setValue(draft)
    cancel()
  }

  return (
    <RootPart {...props}>
      {!editing ? (
        <Pressable part="EditableText.trigger"
          style={displayStyle} disabled={disabled}
          accessibilityLabel={[accessibilityLabel, current || placeholder].filter(Boolean).join(', ')}
          onPress={() => {
            active.current = true
            setDraft(current)
            setError(null)
            setEditing(true)
          }}
        >
          {renderValue ? renderValue(current) : <ValuePart>{current || placeholder}</ValuePart>}
        </Pressable>
      ) : (
        <>
          <InputPart
            accessibilityLabel={accessibilityLabel} accessibilityHint={error ?? undefined}
            autoFocus selectTextOnFocus placeholder={placeholder} returnKeyType="done"
            onAccessibilityEscape={cancel} {...inputProps}
            value={draft}
            onChangeText={(text) => { setDraft(text); setError(null); inputProps?.onChangeText?.(text) }}
            onSubmitEditing={(event) => { save(); inputProps?.onSubmitEditing?.(event) }}
            onBlur={(event) => {
              if (commitOnBlur ?? !renderActions) save()
              inputProps?.onBlur?.(event)
            }}
          />
          {error && (renderError ? renderError(error) : <ErrorPart accessibilityRole="alert">{error}</ErrorPart>)}
          {renderActions?.({ draft, error, save, cancel })}
        </>
      )}
    </RootPart>
  )
}
