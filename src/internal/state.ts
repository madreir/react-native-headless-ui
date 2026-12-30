import { useCallback, useLayoutEffect, useRef, useState } from 'react'

interface NativeControl {
  disabled?: boolean | null
  'aria-disabled'?: boolean
  accessibilityState?: { disabled?: boolean }
}

export function isDisabled(props: NativeControl) {
  return props.disabled ?? props['aria-disabled'] ?? props.accessibilityState?.disabled ?? false
}

export function isInputLocked(
  input: NativeControl & { editable?: boolean; readOnly?: boolean } = {}, disabled?: boolean,
) {
  return (disabled ?? isDisabled(input)) || input.editable === false || input.readOnly === true
}

// On Android, React Native can leave "busy" or "mixed" in contentDescription
// after the state ends. An explicit empty label lets Android read the visible
// children again. Keep the platform argument here so React-only hooks stay light.
export function stateLabel(platform: string, busy: boolean | undefined, label?: string) {
  return platform === 'android' && busy === false ? label ?? '' : label
}

export function useControllableState<T>(
  value: T | undefined,
  initialValue: T,
  onChange?: (value: T) => void,
) {
  const [localValue, setLocalValue] = useState(initialValue)
  const currentValue = value === undefined ? localValue : value
  const latest = useRef({ currentValue, controlled: value !== undefined, onChange })
  useLayoutEffect(() => {
    latest.current = { currentValue, controlled: value !== undefined, onChange }
  }, [currentValue, value, onChange])

  // An interaction and the resulting native blur can arrive before the next render.
  // Only an uncontrolled owner is allowed to accept an update optimistically.
  const setValue = useCallback((nextValue: T) => {
    const state = latest.current
    if (Object.is(nextValue, state.currentValue)) return
    if (!state.controlled) {
      state.currentValue = nextValue
      setLocalValue(nextValue)
    }
    state.onChange?.(nextValue)
  }, [])
  return [currentValue, setValue] as const
}
