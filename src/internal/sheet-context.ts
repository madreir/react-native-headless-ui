import { createContext, useContext } from 'react'
import type { Gesture } from 'react-native-gesture-handler'
import type { SharedValue } from 'react-native-reanimated'
import type { SnapPoint } from './sheet-positions.js'

export interface SheetAnimationConfig {
  duration?: number
  damping?: number
  stiffness?: number
  mass?: number
  overshootClamping?: boolean
}

export interface BottomSheetMethods {
  snapToIndex: (index: number, config?: SheetAnimationConfig) => void
  snapToPosition: (position: SnapPoint, config?: SheetAnimationConfig) => void
  expand: (config?: SheetAnimationConfig) => void
  collapse: (config?: SheetAnimationConfig) => void
  close: (config?: SheetAnimationConfig) => void
  forceClose: (config?: SheetAnimationConfig) => void
}

export interface BottomSheetState extends BottomSheetMethods {
  animatedIndex: SharedValue<number>
  animatedPosition: SharedValue<number>
}

export const SheetContext = createContext<(BottomSheetState & {
  nativeScrollAllowed: boolean
  scrollOffset: SharedValue<number>
  contentGesture: ReturnType<typeof Gesture.Pan>
  setContentHeight: (height: number) => void
}) | null>(null)

export function useBottomSheet(): BottomSheetState {
  const sheet = useContext(SheetContext)
  if (!sheet) throw new Error('useBottomSheet must be called inside BottomSheet')
  return sheet
}
