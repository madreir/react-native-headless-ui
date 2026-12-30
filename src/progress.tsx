import type { ReactNode } from 'react'
import { Platform, View } from 'react-native'
import type { StyleProp, ViewProps, ViewStyle } from 'react-native'
import { clamp, numberBounds } from './internal/geometry.js'
import { stateLabel } from './internal/state.js'
import { createPart } from './internal/parts.js'

const RootPart = createPart('Progress.root', 'View', View)
const FillPart = createPart('Progress.fill', 'View', View)

export interface ProgressState {
  value: number | null
  min: number
  max: number
  fraction: number | null
  indeterminate: boolean
}

export interface ProgressProps extends Omit<ViewProps, 'children'> {
  value?: number | null
  min?: number
  max?: number
  fillStyle?: StyleProp<ViewStyle>
  children?: (state: ProgressState) => ReactNode
}

export function Progress({ value, min = 0, max = 100, fillStyle, children, accessibilityState, accessibilityValue, ...props }: ProgressProps) {
  const { low: lower, high: upper } = numberBounds(min, max)
  const current = value == null || !Number.isFinite(value) ? null : clamp(value, lower, upper)
  const fraction = current == null ? null : lower === upper ? 1 : (current - lower) / (upper - lower)
  const state = { value: current, min: lower, max: upper, fraction, indeterminate: current == null }
  return (
    <RootPart
      accessible {...props} accessibilityRole="progressbar"
      accessibilityState={{ busy: current == null, ...accessibilityState }}
      accessibilityLabel={stateLabel(Platform.OS, accessibilityState?.busy ?? (current == null), props.accessibilityLabel)}
      accessibilityValue={current == null ? accessibilityValue : { min: lower, max: upper, now: current, ...accessibilityValue }}
    >
      {children ? children(state) : (
        <FillPart style={[fillStyle, fraction != null && { width: `${fraction * 100}%` }]} />
      )}
    </RootPart>
  )
}
