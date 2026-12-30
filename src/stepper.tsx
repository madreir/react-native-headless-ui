import { useLayoutEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { Platform, Text, View } from 'react-native'
import type { StyleProp, ViewProps, ViewStyle } from 'react-native'
import { stateLabel, useControllableState } from './internal/state.js'
import { useRequest } from './internal/request.js'
import { StatefulPressable } from './pressable.js'
import type { PressState, PressableProps } from './pressable.js'
import { createPart } from './internal/parts.js'

const RootPart = createPart('Stepper.root', 'View', View)
const ListPart = createPart('Stepper.list', 'View', View)
const LabelPart = createPart('Stepper.label', 'Text', Text)

export interface Step {
  value: string
  label: string
  disabled?: boolean
}
export type StepState = PressState & { index: number; current: boolean; completed: boolean }
export interface StepperState<Item> {
  step: Item
  index: number
  first: boolean
  last: boolean
  pending: boolean
  next: () => void
  previous: () => void
  goTo: (value: string) => void
}

export interface StepperOptions<Item extends Step = Step> {
  steps: readonly Item[]
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  disabled?: boolean
  linear?: boolean
  beforeChange?: (from: Item, to: Item, signal: AbortSignal) => boolean | Promise<boolean>
  onError?: (error: unknown) => void
}
export interface StepperProps<Item extends Step = Step> extends Omit<ViewProps, 'children'>, StepperOptions<Item> {
  listStyle?: StyleProp<ViewStyle>
  stepStyle?: PressableProps<StepState>['style']
  renderStep?: (step: Item, state: StepState) => ReactNode
  children?: (state: StepperState<Item>) => ReactNode
}

export function useStepper<Item extends Step>({
  steps, value, defaultValue, onValueChange, disabled = false, linear = true, beforeChange, onError,
}: StepperOptions<Item>) {
  const available = steps.filter((step) => !step.disabled)
  const [selected, setSelected] = useControllableState(value, defaultValue ?? available[0]?.value ?? '', onValueChange)
  const cursor = Math.max(0, available.findIndex((step) => step.value === selected))
  const step = available[cursor]
  const index = steps.indexOf(step)
  const [pending, setPending] = useState(false)
  const request = useRequest()
  const signature = JSON.stringify(available.map((entry) => entry.value))
  useLayoutEffect(() => {
    setPending(false)
    return request.abort
  }, [request, selected, disabled, signature, linear])
  if (!step) return null

  const positions = new Map(steps.map((entry, i) => [entry.value, i]))
  const maxIndex = linear ? steps.indexOf(available[cursor + 1] ?? step) : steps.length - 1
  const permitted = (item: Item) => !disabled && !item.disabled && (positions.get(item.value) ?? Infinity) <= maxIndex
  const change = async (target: Item | undefined) => {
    if (!target || target === step || request.isPending() || !permitted(target)) return
    if (!beforeChange) {
      setSelected(target.value)
      return
    }
    const signal = request.begin()
    if (!signal) return
    setPending(true)
    let accepted: boolean
    try {
      accepted = await beforeChange(step, target, signal)
    } catch (reason) {
      if (request.finish(signal)) {
        setPending(false)
        onError?.(reason)
      }
      return
    }
    if (!request.finish(signal)) return
    setPending(false)
    if (accepted) setSelected(target.value)
  }
  const stepProps = (entry: Item) => {
    const target = steps[positions.get(entry.value) ?? -1]
    return {
      accessibilityRole: 'button',
      accessibilityLabel: entry.label,
      accessibilityState: { selected: target === step, busy: pending },
      disabled: !target || !permitted(target) || pending,
      onPress: () => { void change(target) },
    } as const
  }
  return {
    step, index, pending, first: cursor === 0, last: cursor === available.length - 1, stepProps,
    next: () => { void change(available[cursor + 1]) },
    previous: () => { void change(available[cursor - 1]) },
    goTo: (name: string) => { void change(available.find((entry) => entry.value === name)) },
  }
}

export function Stepper<Item extends Step>({
  steps, value, defaultValue, onValueChange, disabled, linear, beforeChange, onError,
  listStyle, stepStyle, renderStep, children, ...props
}: StepperProps<Item>) {
  const flow = useStepper({ steps, value, defaultValue, onValueChange, disabled, linear, beforeChange, onError })
  if (!flow) return null
  return (
    <RootPart {...props}>
      <ListPart style={[{ flexDirection: 'row' }, listStyle]} accessibilityState={{ busy: flow.pending }}
        accessibilityLabel={stateLabel(Platform.OS, flow.pending)}>
        {steps.map((entry, i) => (
          <StatefulPressable part="Stepper.step"
            key={entry.value} {...flow.stepProps(entry)} style={stepStyle}
            getState={(state) => ({ ...state, index: i, current: entry === flow.step, completed: !entry.disabled && i < flow.index })}
          >
            {(state) => renderStep ? renderStep(entry, state) : <LabelPart>{entry.label}</LabelPart>}
          </StatefulPressable>
        ))}
      </ListPart>
      {children?.(flow)}
    </RootPart>
  )
}
