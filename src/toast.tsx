import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { AccessibilityInfo, AppState, Platform, View } from 'react-native'
import type { StyleProp, ViewProps, ViewStyle } from 'react-native'
import { useReadingTime } from './internal/timeout.js'
import { createPart } from './internal/parts.js'

const RootPart = createPart('Toast.root', 'View', View)

export interface ToastOptions {
  id?: string
  title: string
  description?: string
  duration?: number
  action?: { label: string; onPress: () => void }
}

export interface ToastControls {
  paused: boolean
  pause: () => void
  resume: () => void
  dismiss: () => void
}

export interface ToastProps extends Omit<ViewProps, 'children'> {
  duration?: number
  onDismiss: () => void
  children: ReactNode | ((controls: ToastControls) => ReactNode)
}

/** A mounted toast represents one notification. Changing its key starts a fresh timer. */
export function Toast({ duration: requested = 4000, onDismiss, children, accessibilityLabel, ...props }: ToastProps) {
  const duration = useReadingTime(requested)
  const [held, setHeld] = useState(false)
  const [background, setBackground] = useState(AppState.currentState === 'background')
  const paused = held || background
  const remaining = useRef(duration)
  const callback = useRef(onDismiss)
  useEffect(() => { callback.current = onDismiss }, [onDismiss])
  useEffect(() => { remaining.current = duration }, [duration])
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => setBackground(state !== 'active'))
    return () => subscription.remove()
  }, [])
  useEffect(() => {
    if (paused || duration <= 0 || !Number.isFinite(duration)) return
    const started = Date.now()
    const timer = setTimeout(() => callback.current(), remaining.current)
    return () => {
      clearTimeout(timer)
      remaining.current = Math.max(0, remaining.current - (Date.now() - started))
    }
  }, [paused, duration])
  useEffect(() => {
    if (accessibilityLabel && Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(accessibilityLabel)
  }, [accessibilityLabel])
  return (
    <RootPart
      accessibilityLiveRegion="polite" accessibilityLabel={accessibilityLabel}
      onAccessibilityEscape={onDismiss} {...props}
    >
      {typeof children === 'function' ? children({
        paused, pause: () => setHeld(true), resume: () => setHeld(false), dismiss: onDismiss,
      }) : children}
    </RootPart>
  )
}

interface ToastQueue {
  show: (toast: ToastOptions | string) => string
  dismiss: (id?: string) => void
  clear: () => void
}

const Context = createContext<ToastQueue | null>(null)

export function useToast(): ToastQueue {
  const value = useContext(Context)
  if (!value) throw new Error('useToast must be inside ToastProvider')
  return value
}

type Entry = ToastOptions & { id: string; sequence: number }
export interface ToastProviderProps {
  children?: ReactNode
  duration?: number
  viewportStyle?: StyleProp<ViewStyle>
  renderToast: (toast: ToastOptions & ToastControls & { id: string }) => ReactNode
}

export function ToastProvider({ children, duration, viewportStyle, renderToast }: ToastProviderProps) {
  const [items, setItems] = useState<Entry[]>([])
  const next = useRef(0)
  const show = useCallback<ToastQueue['show']>((input) => {
    const options = typeof input === 'string' ? { title: input } : input
    const sequence = ++next.current
    const id = options.id ?? 'toast-' + sequence
    const entry = { ...options, sequence, id }
    setItems((queue) => queue.some((item) => item.id === id)
      ? queue.map((item) => item.id === id ? entry : item)
      : [...queue, entry])
    return id
  }, [])
  const dismiss = useCallback((id?: string) => {
    setItems((queue) => id === undefined ? queue.slice(1) : queue.filter((item) => item.id !== id))
  }, [])
  const clear = useCallback(() => setItems([]), [])
  const queue = useMemo(() => ({ show, dismiss, clear }), [show, dismiss, clear])
  const active = items[0]
  return (
    <Context.Provider value={queue}>
      {children}
      {active && (
        <Toast
          key={active.sequence}
          pointerEvents="box-none"
          style={[{ position: 'absolute', bottom: 0, left: 0, right: 0 }, viewportStyle]}
          duration={active.duration ?? duration}
          accessibilityLabel={[active.title, active.description].filter(Boolean).join('. ')}
          onDismiss={() => setItems((current) => current.filter((item) => item.sequence !== active.sequence))}
        >
          {(controls) => renderToast({ ...active, ...controls })}
        </Toast>
      )}
    </Context.Provider>
  )
}
