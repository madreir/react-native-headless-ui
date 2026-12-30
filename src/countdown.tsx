import { useCallback, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { AppState } from 'react-native'

export interface CountdownState {
  remaining: number
  seconds: number
  running: boolean
  finished: boolean
  pause: () => void
  start: () => void
  reset: (start?: boolean) => void
}
export interface CountdownProps {
  duration: number
  autoStart?: boolean
  interval?: number
  onComplete?: () => void
  children: (state: CountdownState) => ReactNode
}

export function Countdown({ duration, autoStart = true, interval = 1000, onComplete, children }: CountdownProps) {
  const length = Number.isFinite(duration) ? Math.max(0, duration) : 0
  const [remaining, setRemaining] = useState(length)
  const [deadline, setDeadline] = useState<number | null>(() => autoStart && length > 0 ? Date.now() + length : null)
  const callback = useRef(onComplete)
  useEffect(() => { callback.current = onComplete }, [onComplete])
  const reset = useCallback((start = autoStart) => {
    setRemaining(length)
    setDeadline(start && length > 0 ? Date.now() + length : null)
  }, [length, autoStart])

  useEffect(() => { reset() }, [reset])
  useEffect(() => {
    if (deadline === null) return
    const step = Number.isFinite(interval) ? Math.max(16, interval) : 1000
    let completed = false
    let timer: ReturnType<typeof setTimeout>
    const update = () => {
      clearTimeout(timer)
      if (completed) return
      const next = Math.max(0, deadline - Date.now())
      setRemaining(next)
      if (next > 0) timer = setTimeout(update, next % step || step)
      else {
        completed = true
        setDeadline(null)
        callback.current?.()
      }
    }
    update()
    const subscription = AppState.addEventListener('change', (state) => { if (state === 'active') update() })
    return () => {
      clearTimeout(timer)
      subscription.remove()
    }
  }, [deadline, interval])

  return children({
    remaining, seconds: Math.ceil(remaining / 1000), running: deadline !== null, finished: remaining === 0,
    pause: () => {
      if (deadline == null) return
      setRemaining(Math.max(0, deadline - Date.now()))
      setDeadline(null)
    },
    start: () => { if (deadline == null && remaining > 0) setDeadline(Date.now() + remaining) },
    reset,
  })
}
