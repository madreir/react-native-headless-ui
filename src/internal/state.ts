import { useCallback, useState } from 'react'

export function useControllableState<T>(
  value: T | undefined,
  initialValue: T,
  onChange?: (value: T) => void,
) {
  const [localValue, setLocalValue] = useState(initialValue)
  const currentValue = value === undefined ? localValue : value
  const setValue = useCallback((nextValue: T) => {
    if (Object.is(nextValue, currentValue)) return
    if (value === undefined) setLocalValue(nextValue)
    onChange?.(nextValue)
  }, [currentValue, onChange, value])
  return [currentValue, setValue] as const
}
