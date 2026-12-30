import { useEffect } from 'react'
import type { ReactNode } from 'react'
import { Text } from 'react-native'
import type { StyleProp, TextStyle } from 'react-native'
import { Popover } from './popover.js'
import type { PopoverProps } from './popover.js'
import { useControllableState } from './internal/state.js'
import { useReadingTime } from './internal/timeout.js'
import { createPart } from './internal/parts.js'

const LabelPart = createPart('Tooltip.label', 'Text', Text)

export interface TooltipProps extends Omit<PopoverProps, 'children' | 'presentation'> {
  label: string
  duration?: number
  textStyle?: StyleProp<TextStyle>
  renderLabel?: (label: string) => ReactNode
}

export function Tooltip({
  label, duration: requested = 3000, textStyle, renderLabel, open, defaultOpen = false, onOpenChange, triggerProps, ...props
}: TooltipProps) {
  const [visible, setVisible] = useControllableState(open, defaultOpen, onOpenChange)
  const duration = useReadingTime(visible ? requested : 0)
  useEffect(() => {
    if (!visible || duration <= 0 || !Number.isFinite(duration)) return
    const timeout = setTimeout(() => setVisible(false), duration)
    return () => clearTimeout(timeout)
  }, [visible, setVisible, duration, label])

  return (
    <Popover
      side="top" openOn="longPress" {...props}
      triggerProps={{ accessibilityHint: label, ...triggerProps }}
      open={visible} onOpenChange={setVisible}
    >
      {renderLabel ? renderLabel(label) : <LabelPart accessibilityLiveRegion="polite" style={textStyle}>{label}</LabelPart>}
    </Popover>
  )
}
