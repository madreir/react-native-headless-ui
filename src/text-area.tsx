import { useLayoutEffect, useRef, useState } from 'react'
import type { ComponentProps, ReactNode } from 'react'
import { Platform, TextInput, View } from 'react-native'
import type { StyleProp, ViewStyle } from 'react-native'
import { isInputLocked, useControllableState } from './internal/state.js'
import { createPart } from './internal/parts.js'

const InputPart = createPart('TextArea.input', 'TextInput', TextInput)
const RootPart = createPart('TextArea.root', 'View', View)

export interface TextAreaState {
  value: string
  focused: boolean
  disabled: boolean
  remaining: number | null
  height: number | undefined
  scrollable: boolean
}

export interface TextAreaProps extends Omit<ComponentProps<typeof TextInput>, 'children' | 'multiline'> {
  disabled?: boolean
  autoGrow?: boolean
  minHeight?: number
  maxHeight?: number
  onValueChange?: (text: string) => void
  containerStyle?: StyleProp<ViewStyle>
  renderFooter?: (state: TextAreaState) => ReactNode
}

function limitText(value: string, limit: number | undefined) {
  if (limit === undefined || value.length <= limit) return value
  const last = value.charCodeAt(limit - 1)
  return value.slice(0, last >= 0xd800 && last <= 0xdbff ? limit - 1 : limit)
}

export function TextArea({
  value, defaultValue = '', onValueChange, onChangeText, disabled,
  autoGrow = true, minHeight, maxHeight, maxLength, style, containerStyle, renderFooter,
  onFocus, onBlur, onLayout, onContentSizeChange, scrollEnabled, ...props
}: TextAreaProps) {
  const [text, setText] = useControllableState(value, defaultValue, onValueChange)
  const [focused, setFocused] = useState(false)
  const [size, setMeasured] = useState<number>()
  const nativeText = useRef(text)
  // On iOS, Fabric can send the previous UITextView content size during
  // a replacement. Pinning that size prevents future intrinsic layout.
  const intrinsic = Platform.OS === 'ios'
  // A controlled replacement can leave Android's old layout intact until
  // the next keystroke. Let the input measure its new contents from scratch.
  useLayoutEffect(() => {
    if (!intrinsic && (!text || text !== nativeText.current || !autoGrow)) setMeasured(undefined)
    nativeText.current = text
  }, [text, autoGrow, intrinsic])
  const measured = text && autoGrow ? size : undefined
  const min = minHeight != null && Number.isFinite(minHeight) ? Math.max(0, minHeight) : 0
  const max = maxHeight != null && Number.isFinite(maxHeight) ? Math.max(min, maxHeight) : Infinity
  const limit = maxLength != null && Number.isFinite(maxLength) ? Math.max(0, Math.trunc(maxLength)) : undefined
  const locked = isInputLocked(props, disabled)
  const height = autoGrow && measured != null ? Math.max(min, Math.min(max, measured)) : undefined
  const scrollable = scrollEnabled ?? (!autoGrow || (measured != null && (intrinsic ? measured >= max : measured > max)))
  const remaining = limit === undefined ? null : limit - text.length

  const input = (
    <InputPart
      textAlignVertical="top" {...props} multiline value={text} maxLength={limit} editable={!locked}
      readOnly={locked} accessibilityState={{ ...props.accessibilityState, disabled: locked }}
      scrollEnabled={scrollable} style={[style, minHeight != null && { minHeight: min },
        Number.isFinite(max) && { maxHeight: max }, !intrinsic && height !== undefined && { height }]}
      onChangeText={(next) => {
        if (locked) return
        const safe = limitText(next, limit)
        nativeText.current = safe
        setText(safe)
        onChangeText?.(safe)
      }}
      onFocus={(event) => { setFocused(true); onFocus?.(event) }}
      onBlur={(event) => { setFocused(false); onBlur?.(event) }}
      onLayout={intrinsic ? (event) => {
        const height = event.nativeEvent.layout.height
        if (Number.isFinite(height) && height > 0) setMeasured(Math.ceil(height))
        onLayout?.(event)
      } : onLayout}
      onContentSizeChange={(event) => {
        const size = event.nativeEvent.contentSize.height
        if (!intrinsic && text && autoGrow && Number.isFinite(size) && size > 0) setMeasured(Math.ceil(size))
        onContentSizeChange?.(event)
      }}
    />
  )
  if (!renderFooter && !containerStyle) return input
  return (
    <RootPart style={containerStyle}>
      {input}
      {renderFooter?.({ value: text, focused, disabled: locked, remaining, height, scrollable })}
    </RootPart>
  )
}
