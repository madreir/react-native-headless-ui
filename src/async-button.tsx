import { useLayoutEffect, useState } from 'react'
import { StatefulPressable } from './pressable.js'
import type { PressableProps, PressState } from './pressable.js'
import { useRequest } from './internal/request.js'

export interface AsyncButtonState extends PressState {
  status: 'idle' | 'pending' | 'success' | 'error'
  pending: boolean
  error: unknown
}

export interface AsyncButtonProps<Result = void> extends Omit<PressableProps<AsyncButtonState>, 'onPress' | 'animation'> {
  onPress: (signal: AbortSignal) => Result | Promise<Result>
  onSuccess?: (result: Result) => void
  onError?: (error: unknown) => void
  resetKey?: string | number
}

export function AsyncButton<Result = void>({
  onPress, onSuccess, onError, resetKey, disabled, accessibilityState, ...props
}: AsyncButtonProps<Result>) {
  const request = useRequest()
  const [status, setStatus] = useState<AsyncButtonState['status']>('idle')
  const [error, setError] = useState<unknown>(null)
  const pending = status === 'pending'
  const locked = Boolean(disabled ?? props['aria-disabled'] ?? accessibilityState?.disabled)

  useLayoutEffect(() => {
    request.abort()
    setStatus('idle')
    setError(null)
  }, [request, resetKey])

  async function press() {
    if (locked) return
    const signal = request.begin()
    if (!signal) return
    setStatus('pending')
    setError(null)
    let result: Result
    try {
      result = await onPress(signal)
    } catch (reason) {
      if (request.finish(signal)) {
        setStatus('error')
        setError(() => reason)
        onError?.(reason)
      }
      return
    }
    if (!request.finish(signal)) return
    setStatus('success')
    onSuccess?.(result)
  }

  return (
    <StatefulPressable part="AsyncButton.root"
      {...props} disabled={locked || pending} accessibilityState={{ ...accessibilityState, busy: pending || !!accessibilityState?.busy }}
      getState={(state) => ({ ...state, status, pending, error })}
      onPress={() => { void press() }}
    />
  )
}
