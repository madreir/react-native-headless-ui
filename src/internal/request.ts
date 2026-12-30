import { useLayoutEffect, useMemo, useRef } from 'react'

// One request per owner. The synchronous lock closes the gap between a tap
// and React disabling its target. The identity check also covers work whose
// implementation ignores AbortSignal.
export function useRequest() {
  const active = useRef<AbortController | null>(null)
  const mounted = useRef(true)
  const request = useMemo(() => ({
    isPending() {
      return active.current !== null
    },
    begin() {
      if (!mounted.current || active.current) return null
      active.current = new AbortController()
      return active.current.signal
    },
    finish(signal: AbortSignal) {
      if (active.current?.signal !== signal) return false
      active.current = null
      return true
    },
    abort() {
      const current = active.current
      active.current = null
      current?.abort()
    },
  }), [])
  useLayoutEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      request.abort()
    }
  }, [request])
  return request
}
