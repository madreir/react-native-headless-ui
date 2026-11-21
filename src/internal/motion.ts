import { useEffect, useState } from 'react'
import { AccessibilityInfo, Platform } from 'react-native'

export const useNativeDriver = Platform.OS !== 'web'

export function useSystemReducedMotion() {
  const [reduced, setReduced] = useState(false)
  useEffect(() => {
    let active = true
    void AccessibilityInfo.isReduceMotionEnabled?.().then((value) => {
      if (active) setReduced(value)
    }).catch(() => {})
    const subscription = AccessibilityInfo.addEventListener?.('reduceMotionChanged', (value) => {
      setReduced(value)
    })
    return () => {
      active = false
      subscription?.remove()
    }
  }, [])
  return reduced
}
