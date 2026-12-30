import { useEffect } from 'react'
import type { ComponentProps } from 'react'
import { AppState, Text, TextInput, View } from 'react-native'
import type { StyleProp, ViewStyle } from 'react-native'
import { StatefulPressable } from './pressable.js'
import type { PressState, PressableProps } from './pressable.js'
import { isInputLocked, useControllableState } from './internal/state.js'
import { createPart } from './internal/parts.js'

const RootPart = createPart('PasswordField.root', 'View', View)
const InputPart = createPart('PasswordField.input', 'TextInput', TextInput)
const ToggleLabelPart = createPart('PasswordField.toggleLabel', 'Text', Text)

export type PasswordToggleState = PressState & { visible: boolean }
export interface PasswordFieldProps extends Omit<ComponentProps<typeof TextInput>, 'secureTextEntry' | 'multiline' | 'children'> {
  visible?: boolean
  defaultVisible?: boolean
  onVisibleChange?: (visible: boolean) => void
  disabled?: boolean
  hideOnBlur?: boolean
  showLabel?: string
  hideLabel?: string
  containerStyle?: StyleProp<ViewStyle>
  toggleStyle?: PressableProps<PasswordToggleState>['style']
  renderToggle?: PressableProps<PasswordToggleState>['children']
}

export function PasswordField({
  visible, defaultVisible = false, onVisibleChange, disabled, hideOnBlur = true,
  showLabel = 'Show password', hideLabel = 'Hide password', style, containerStyle, toggleStyle, renderToggle,
  onBlur, ...props
}: PasswordFieldProps) {
  const [shown, setShown] = useControllableState(visible, defaultVisible, onVisibleChange)
  const locked = isInputLocked(props, disabled)
  useEffect(() => {
    if (!shown) return
    if (locked) setShown(false)
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') setShown(false)
    })
    return () => subscription.remove()
  }, [locked, shown, setShown])
  const revealed = shown && !locked
  const label = revealed ? hideLabel : showLabel
  return (
    <RootPart style={[{ flexDirection: 'row', alignItems: 'center' }, containerStyle]}>
      <InputPart
        autoComplete="current-password" autoCapitalize="none" autoCorrect={false}
        {...props}
        accessibilityState={{ ...props.accessibilityState, disabled: locked }}
        style={[{ flex: 1 }, style]} editable={!locked} readOnly={locked} secureTextEntry={!revealed}
        onBlur={(event) => { if (hideOnBlur) setShown(false); onBlur?.(event) }}
      />
      <StatefulPressable part="PasswordField.toggle"
        accessibilityLabel={label} accessibilityRole="togglebutton" accessibilityState={{ checked: revealed }}
        getState={(state) => ({ ...state, visible: revealed })}
        onPress={() => setShown(!revealed)} disabled={locked} style={toggleStyle}
      >
        {renderToggle ?? <ToggleLabelPart>{label}</ToggleLabelPart>}
      </StatefulPressable>
    </RootPart>
  )
}
