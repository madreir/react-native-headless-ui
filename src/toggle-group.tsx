import { createContext, useContext, useMemo } from 'react'
import { Platform, View } from 'react-native'
import type { ViewProps } from 'react-native'
import { useAnimationState } from './internal/animation.js'
import type { StateAnimation } from './internal/animation.js'
import { isDisabled, useControllableState } from './internal/state.js'
import { StatefulPressable } from './pressable.js'
import type { PressableProps, PressState } from './pressable.js'
import { createPart } from './internal/parts.js'

const RootPart = createPart('ToggleGroup.root', 'View', View)

const isWeb = Platform.OS === 'web'
const empty: readonly string[] = []
const ToggleGroupContext = createContext<ReturnType<typeof useToggleGroup> | null>(null)

export interface ToggleGroupState {
  value: readonly string[]
  disabled: boolean
}

export interface ToggleGroupOptions {
  value?: readonly string[]
  defaultValue?: readonly string[]
  onValueChange?: (value: readonly string[]) => void
  multiple?: boolean
  required?: boolean
  maxSelected?: number
  disabled?: boolean
}

export interface ToggleGroupProps extends ViewProps, ToggleGroupOptions {
  animation?: StateAnimation<ToggleGroupState>
}

export function useToggleGroup({
  value, defaultValue = empty, onValueChange, multiple = false, required = false,
  maxSelected, disabled = false,
}: ToggleGroupOptions = {}) {
  const [current, setCurrent] = useControllableState(value, defaultValue, onValueChange)
  const values = useMemo(() => multiple ? [...new Set(current)] : current.slice(0, 1), [current, multiple])
  const canToggle = (item: string) => values.includes(item)
    ? !required || values.length > 1
    : !multiple || maxSelected === undefined || values.length < Math.floor(maxSelected)
  const itemProps = (item: string, itemDisabled = false) => {
    const selected = values.includes(item)
    const locked = disabled || itemDisabled || !canToggle(item)
    return {
      ...(isWeb ? { 'aria-pressed': selected } : {}),
      accessibilityRole: isWeb ? 'button' : 'togglebutton',
      accessibilityState: { checked: isWeb ? undefined : selected, disabled: locked },
      disabled: locked,
      onPress: () => {
        if (locked) return
        if (selected) setCurrent(values.filter((value) => value !== item))
        else setCurrent(multiple ? [...values, item] : [item])
      },
    } as const
  }
  return { value: values, disabled, itemProps }
}

export function ToggleGroup({
  value, defaultValue, onValueChange, multiple, required, maxSelected, disabled, animation, ...props
}: ToggleGroupProps) {
  const group = useToggleGroup({
    value, defaultValue, onValueChange, multiple, required, maxSelected, disabled: disabled ?? isDisabled(props),
  })
  useAnimationState(animation, { value: group.value, disabled: group.disabled })
  const Root = animation?.hosts.View ?? View
  return (
    <ToggleGroupContext.Provider value={group}>
      <RootPart host={Root} {...props} {...(isWeb ? { role: 'group', 'aria-disabled': group.disabled || undefined } : {})} />
    </ToggleGroupContext.Provider>
  )
}

export type ToggleGroupItemState = PressState & { selected: boolean }

export interface ToggleGroupItemProps extends PressableProps<ToggleGroupItemState> {
  value: string
}

export function ToggleGroupItem({ value, ...props }: ToggleGroupItemProps) {
  const group = useContext(ToggleGroupContext)
  if (!group) throw new Error('ToggleGroupItem must be inside ToggleGroup')
  const selected = group.value.includes(value)
  const button = group.itemProps(value, isDisabled(props))

  return (
    <StatefulPressable part="ToggleGroup.item"
      {...props} {...button}
      getState={(state) => ({ ...state, selected })}
      accessibilityState={{ ...props.accessibilityState, ...button.accessibilityState }}
      onPress={(event) => { button.onPress(); props.onPress?.(event) }}
    />
  )
}
