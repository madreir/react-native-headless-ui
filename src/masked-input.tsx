import { useMemo, useRef, useState } from 'react'
import type { ComponentProps } from 'react'
import { TextInput } from 'react-native'
import { compileMask, editMask, projectMask } from './internal/mask.js'
import { isInputLocked, useControllableState } from './internal/state.js'
import { createPart } from './internal/parts.js'

const InputPart = createPart('MaskedInput.input', 'TextInput', TextInput)

export interface MaskedInputProps extends Omit<ComponentProps<typeof TextInput>, 'children' | 'maxLength' | 'multiline'> {
  mask: string
  disabled?: boolean
  onValueChange?: (raw: string) => void
  onComplete?: (raw: string) => void
}

export function formatMaskedValue(value: string, mask: string) {
  return projectMask(value, compileMask(mask)).text
}

export function MaskedInput({
  mask, value, defaultValue = '', disabled, onValueChange, onComplete, onChangeText,
  onSelectionChange, selection, ...props
}: MaskedInputProps) {
  const pattern = useMemo(() => compileMask(mask), [mask])
  const [current, update] = useControllableState(value, defaultValue, onValueChange)
  const display = projectMask(current, pattern)
  const last = useRef(selection)
  const [caret, setCaret] = useState<{ raw: string; start: number }>()
  const locked = isInputLocked(props, disabled) || !pattern.slots.length
  return (
    <InputPart
      autoCorrect={false} autoCapitalize="none" {...props}
      editable={!locked} readOnly={locked} accessibilityState={{ ...props.accessibilityState, disabled: locked }}
      value={display.text}
      selection={selection ?? (caret?.raw === display.raw ? { start: caret.start, end: caret.start } : undefined)}
      onSelectionChange={(event) => {
        last.current = event.nativeEvent.selection
        setCaret(undefined)
        onSelectionChange?.(event)
      }}
      onChangeText={(text) => {
        if (locked) return
        const next = editMask(display, text, pattern, selection ?? last.current)
        last.current = { start: next.caret, end: next.caret }
        if (!selection) setCaret({ raw: next.raw, start: next.caret })
        if (next.raw === display.raw) return
        update(next.raw)
        onChangeText?.(next.text)
        if (next.complete) onComplete?.(next.raw)
      }}
    />
  )
}
