import { useRef, useState } from 'react'
import type { ComponentProps, ReactNode } from 'react'
import { Text, TextInput, View } from 'react-native'
import type { ViewProps } from 'react-native'
import { insertTags } from './internal/tags.js'
import type { TagRejection } from './internal/tags.js'
import { isDisabled, isInputLocked, useControllableState } from './internal/state.js'
import { StatefulPressable } from './pressable.js'
import type { PressableProps, PressState } from './pressable.js'
import { createPart } from './internal/parts.js'

const RootPart = createPart('TagsInput.root', 'View', View)
const LabelPart = createPart('TagsInput.label', 'Text', Text)
const InputPart = createPart('TagsInput.input', 'TextInput', TextInput)

export type TagState = PressState & { tag: string; index: number }
export interface TagsInputProps extends Omit<ViewProps, 'children'> {
  accessibilityLabel: string
  value?: readonly string[]
  defaultValue?: readonly string[]
  onValueChange?: (value: readonly string[]) => void
  disabled?: boolean
  maxTags?: number
  validate?: (tag: string) => boolean
  onReject?: (tag: string, reason: TagRejection) => void
  commitOnBlur?: boolean
  separators?: string
  inputProps?: Omit<ComponentProps<typeof TextInput>, 'value' | 'defaultValue'>
  tagStyle?: PressableProps<TagState>['style']
  renderTag?: (state: TagState) => ReactNode
  removeLabel?: (tag: string) => string
}

export function TagsInput({
  accessibilityLabel, value, defaultValue = [], onValueChange, disabled: disabledProp, maxTags = Infinity,
  validate, onReject, commitOnBlur = false, separators = ',;\n', inputProps, tagStyle, renderTag,
  removeLabel = (tag) => 'Remove ' + tag, style, ...props
}: TagsInputProps) {
  const [tags, setTags] = useControllableState(value, defaultValue, onValueChange)
  const disabled = disabledProp ?? isDisabled(props)
  const inputLocked = disabled || isInputLocked(inputProps)
  const [draft, setDraft] = useState('')
  const buffer = useRef('')
  const add = (input: string, commit = false) => {
    if (inputLocked) return
    const parts: string[] = []
    let pending = ''
    for (const character of input) {
      if (separators.includes(character)) {
        parts.push(pending)
        pending = ''
      } else pending += character
    }
    if (commit) {
      parts.push(pending)
      pending = ''
    }
    if (parts.length) {
      const result = insertTags(tags, parts, maxTags, validate)
      if (tags.length !== result.tags.length) setTags(result.tags)
      for (const { tag, reason } of result.rejected) onReject?.(tag, reason)
    }
    buffer.current = pending
    setDraft(pending)
  }
  const remove = (index: number) => {
    if (!disabled && index >= 0) setTags(tags.filter((_, i) => index !== i))
  }
  return (
    <RootPart {...props} style={[{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' }, style]}>
      {tags.map((tag, index) => (
        <StatefulPressable part="TagsInput.tag"
          key={tag}
          accessibilityLabel={removeLabel(tag)} disabled={disabled}
          style={tagStyle} getState={(state) => ({ ...state, tag, index })}
          onPress={() => remove(index)}
        >
          {renderTag ?? <LabelPart>{tag}</LabelPart>}
        </StatefulPressable>
      ))}
      <InputPart
        accessibilityLabel={accessibilityLabel} submitBehavior="submit" autoCapitalize="none" autoCorrect={false}
        {...inputProps}
        style={[{ flexGrow: 1 }, inputProps?.style]} editable={!inputLocked} readOnly={inputLocked}
        accessibilityState={{ ...inputProps?.accessibilityState, disabled: inputLocked }}
        value={draft}
        onChangeText={(text) => { if (!inputLocked) { add(text); inputProps?.onChangeText?.(text) } }}
        onKeyPress={(event) => {
          if (!inputLocked && event.nativeEvent.key === 'Backspace' && !buffer.current) remove(tags.length - 1)
          inputProps?.onKeyPress?.(event)
        }}
        onSubmitEditing={(event) => { add(buffer.current, true); inputProps?.onSubmitEditing?.(event) }}
        onBlur={(event) => { if (commitOnBlur) add(buffer.current, true); inputProps?.onBlur?.(event) }}
      />
    </RootPart>
  )
}
