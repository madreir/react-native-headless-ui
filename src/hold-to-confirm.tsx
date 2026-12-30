import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Animated, AppState } from 'react-native'
import { useNativeDriver, useSystemReducedMotion } from './internal/motion.js'
import { StatefulPressable } from './pressable.js'
import type { PressableProps, PressState } from './pressable.js'

export interface HoldState extends PressState {
  progress: Animated.Value
  confirmed: boolean
}

export interface HoldToConfirmProps extends Omit<PressableProps<HoldState>, 'onLongPress' | 'delayLongPress' | 'animation'> {
  /** Drive a custom progress value instead of the default Animated.Value. */
  motion?: { start(duration: number): void; reset(): void; confirm(): void }
  duration?: number
  onConfirm: () => void
  onCancel?: () => void
  confirmLabel?: string
}

export function HoldToConfirm({
  motion, duration = 900, onConfirm, onCancel, disabled: disabledProp, confirmLabel = 'Confirm',
  onPressIn, onPressOut, accessibilityActions, onAccessibilityAction, ...props
}: HoldToConfirmProps) {
  const progress = useRef(new Animated.Value(0)).current
  const reduced = useSystemReducedMotion()
  const disabled = disabledProp ?? props['aria-disabled'] ?? props.accessibilityState?.disabled ?? false
  const delay = Math.max(100, Number.isFinite(duration) ? duration : 900)
  const [confirmed, setConfirmed] = useState(false)
  const phase = useRef<'idle' | 'holding' | 'confirmed'>('idle')
  const reset = useCallback(() => {
    const cancelled = phase.current === 'holding'
    phase.current = 'idle'
    motion?.reset()
    progress.stopAnimation()
    progress.setValue(0)
    setConfirmed(false)
    if (cancelled) onCancel?.()
  }, [progress, onCancel, motion])
  const confirm = () => {
    if (disabled || phase.current === 'confirmed') return
    if (phase.current === 'holding') {
      phase.current = 'confirmed'
      motion?.confirm()
      progress.setValue(1)
      setConfirmed(true)
    }
    onConfirm()
  }

  useLayoutEffect(() => {
    if (disabled) reset()
  }, [disabled, reset])
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => { if (state !== 'active') reset() })
    return () => subscription.remove()
  }, [reset])
  useLayoutEffect(() => () => {
    phase.current = 'idle'
    motion?.reset()
    progress.stopAnimation()
  }, [progress, motion])

  return (
    <StatefulPressable part="HoldToConfirm.root"
      {...props} disabled={disabled}
      getState={(state) => ({ ...state, progress, confirmed })}
      delayLongPress={delay}
      onPressIn={(event) => {
        if (disabled) return
        phase.current = 'holding'
        progress.setValue(0)
        if (motion) motion.start(delay)
        else if (!reduced) Animated.timing(progress, { toValue: 1, duration: delay, useNativeDriver }).start()
        onPressIn?.(event)
      }}
      onLongPress={() => { if (phase.current === 'holding') confirm() }}
      onPressOut={(event) => {
        reset()
        onPressOut?.(event)
      }}
      accessibilityActions={[...accessibilityActions ?? [], { name: 'confirm', label: confirmLabel }]}
      onAccessibilityAction={(event) => {
        if (event.nativeEvent.actionName === 'confirm') confirm()
        else onAccessibilityAction?.(event)
      }}
    />
  )
}
