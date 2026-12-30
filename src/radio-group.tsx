import { createContext, useContext } from 'react'
import { View } from 'react-native'
import type { ViewProps } from 'react-native'
import { StatefulPressable } from './pressable.js'
import type { PressableProps, PressState } from './pressable.js'
import { isDisabled, useControllableState } from './internal/state.js'
import { useAnimationState } from './internal/animation.js'
import type { StateAnimation } from './internal/animation.js'
import { createPart } from './internal/parts.js'

const RootPart = createPart('RadioGroup.root', 'View', View)

const RadioContext = createContext<ReturnType<typeof useRadioGroup> | null>(null)

export interface RadioGroupState {
  value: string | null
  disabled: boolean
}

export interface RadioGroupOptions {
  value?: string | null
  defaultValue?: string | null
  disabled?: boolean
  onValueChange?: (value: string | null) => void
}

export interface RadioGroupProps extends ViewProps, RadioGroupOptions {
  animation?: StateAnimation<RadioGroupState>
}

export function useRadioGroup({
  value, defaultValue = null, disabled = false, onValueChange,
}: RadioGroupOptions = {}) {
  const [selected, select] = useControllableState(value, defaultValue, onValueChange)
  const groupProps = { accessibilityRole: 'radiogroup' } as const
  const itemProps = (item: string, itemDisabled = false) => {
    const locked = disabled || itemDisabled
    return {
      accessibilityRole: 'radio',
      accessibilityState: { checked: selected === item, disabled: locked },
      disabled: locked,
      onPress: () => { if (!locked) select(item) },
    } as const
  }
  return { value: selected, disabled, groupProps, itemProps }
}

export function RadioGroup({
  value, defaultValue, disabled, onValueChange, animation, ...props
}: RadioGroupProps) {
  const group = useRadioGroup({ value, defaultValue, onValueChange, disabled: disabled ?? isDisabled(props) })
  useAnimationState(animation, { value: group.value, disabled: group.disabled })
  const Root = animation?.hosts.View ?? View
  return (
    <RadioContext.Provider value={group}>
      <RootPart host={Root} {...props} {...group.groupProps} />
    </RadioContext.Provider>
  )
}

export type RadioState = PressState & { checked: boolean }

export interface RadioProps extends PressableProps<RadioState> {
  value: string
}

export function Radio({ value, ...props }: RadioProps) {
  const group = useContext(RadioContext)
  if (!group) throw new Error('Radio must be inside RadioGroup')
  const button = group.itemProps(value, isDisabled(props))

  return (
    <StatefulPressable part="RadioGroup.item"
      {...props} {...button}
      getState={(state) => ({ ...state, checked: button.accessibilityState.checked })}
      accessibilityState={{ ...props.accessibilityState, ...button.accessibilityState }}
      onPress={(event) => { button.onPress(); props.onPress?.(event) }}
    />
  )
}
