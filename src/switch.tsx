import { View } from 'react-native'
import type { StyleProp, ViewStyle } from 'react-native'
import { StatefulPressable } from './pressable.js'
import type { PressableProps, PressState } from './pressable.js'
import { isDisabled, useControllableState } from './internal/state.js'
import { createPart } from './internal/parts.js'

const TrackPart = createPart('Switch.track', 'View', View)
const ThumbPart = createPart('Switch.thumb', 'View', View)

export type SwitchState = PressState & { checked: boolean }
type PartStyle = StyleProp<ViewStyle> | ((state: SwitchState) => StyleProp<ViewStyle>)

export interface SwitchProps extends PressableProps<SwitchState> {
  checked?: boolean
  defaultChecked?: boolean
  onCheckedChange?: (checked: boolean) => void
  trackStyle?: PartStyle
  thumbStyle?: PartStyle
}

export type SwitchOptions = Pick<SwitchProps, 'checked' | 'defaultChecked' | 'onCheckedChange' | 'disabled'>

export function useSwitch({ checked, defaultChecked = false, onCheckedChange, disabled }: SwitchOptions = {}) {
  const [selected, setSelected] = useControllableState(checked, defaultChecked, onCheckedChange)
  const buttonProps = {
    accessibilityRole: 'switch',
    accessibilityState: { checked: selected, disabled: !!disabled },
    disabled: !!disabled,
    onPress: () => { if (!disabled) setSelected(!selected) },
  } as const
  return { checked: selected, buttonProps }
}

export function Switch({
  checked, defaultChecked, onCheckedChange, animation, trackStyle, thumbStyle, children, ...props
}: SwitchProps) {
  const control = useSwitch({ checked, defaultChecked, onCheckedChange, disabled: isDisabled(props) })
  const Part = animation?.hosts.View ?? View

  return (
    <StatefulPressable part="Switch.root"
      {...props} {...control.buttonProps}
      animation={animation}
      getState={(state) => ({ ...state, checked: control.checked })}
      accessibilityState={{ ...props.accessibilityState, ...control.buttonProps.accessibilityState }}
      onPress={(event) => { control.buttonProps.onPress(); props.onPress?.(event) }}
    >
      {(state) => (
        <>
          <TrackPart host={Part} pointerEvents="none" style={typeof trackStyle === 'function' ? trackStyle(state) : trackStyle}>
            <ThumbPart host={Part} style={typeof thumbStyle === 'function' ? thumbStyle(state) : thumbStyle} />
          </TrackPart>
          {typeof children === 'function' ? children(state) : children}
        </>
      )}
    </StatefulPressable>
  )
}
