import { useEffect, useState } from 'react'
import { AccessibilityInfo, Platform } from 'react-native'

// Android's user-selected reading time is a minimum, never a request to
// shorten a notification. A non-positive duration remains persistent.
export function useReadingTime(duration: number) {
  const [recommendation, setRecommendation] = useState<{ requested: number; duration: number }>()
  useEffect(() => {
    if (Platform.OS !== 'android' || !Number.isFinite(duration) || duration <= 0) return
    let current = true
    AccessibilityInfo.getRecommendedTimeoutMillis(Math.ceil(duration)).then((next) => {
      if (current && Number.isFinite(next) && next > duration) setRecommendation({ requested: duration, duration: next })
    }, () => {})
    return () => { current = false }
  }, [duration])
  return recommendation?.requested === duration ? recommendation.duration : duration
}
