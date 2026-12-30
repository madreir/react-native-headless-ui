import { Platform } from 'react-native'
import { StatefulPressable } from './pressable.js'
import type { PressableProps, PressState } from './pressable.js'
import { isDisabled, useControllableState } from './internal/state.js'

export type Checked = boolean | 'mixed'
export type CheckboxState = PressState & { checked: Checked }

export interface CheckboxProps extends PressableProps<CheckboxState> {
  checked?: Checked
  defaultChecked?: Checked
  onCheckedChange?: (checked: Checked) => void
}

export type CheckboxOptions = Pick<CheckboxProps, 'checked' | 'defaultChecked' | 'onCheckedChange' | 'disabled'>

export function useCheckbox({ checked, defaultChecked = false, onCheckedChange, disabled }: CheckboxOptions = {}) {
  const [selected, setSelected] = useControllableState(checked, defaultChecked, onCheckedChange)
  const buttonProps = {
    accessibilityRole: 'checkbox',
    accessibilityState: {
      // Android refreshes the spoken description for mixed but not for a
      // boolean checked state alone. An explicit idle state clears "mixed".
      ...(Platform.OS === 'android' && selected !== 'mixed' ? { busy: false } : {}),
      checked: selected, disabled: !!disabled,
    },
    disabled: !!disabled,
    onPress: () => { if (!disabled) setSelected(selected !== true) },
  } as const
  return { checked: selected, buttonProps }
}

export function Checkbox({ checked, defaultChecked, onCheckedChange, ...props }: CheckboxProps) {
  const box = useCheckbox({ checked, defaultChecked, onCheckedChange, disabled: isDisabled(props) })
  return (
    <StatefulPressable part="Checkbox.root"
      {...props} {...box.buttonProps}
      getState={(state) => ({ ...state, checked: box.checked })}
      accessibilityState={{
        ...box.buttonProps.accessibilityState, ...props.accessibilityState,
        checked: box.checked, disabled: box.buttonProps.disabled,
      }}
      onPress={(event) => { box.buttonProps.onPress(); props.onPress?.(event) }}
    />
  )
}
