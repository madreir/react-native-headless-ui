import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { ComponentRef, ReactNode, RefObject } from 'react'
import { I18nManager, Modal, StyleSheet, View, useWindowDimensions } from 'react-native'
import type { LayoutChangeEvent, Pressable as NativePressable, StyleProp, ViewProps, ViewStyle } from 'react-native'
import { StatefulPressable, Pressable } from './pressable.js'
import type { PressableProps, PressState } from './pressable.js'
import { useControllableState } from './internal/state.js'
import { placePopover } from './internal/placement.js'
import type { Align, Insets, Placement, Rect } from './internal/placement.js'
import { createPart } from './internal/parts.js'

const ViewportPart = createPart('Popover.viewport', 'View', View)
const ContentPart = createPart('Popover.content', 'View', View)

export type PopoverTriggerState = PressState & { open: boolean }
export interface PopoverContentState {
  close: () => void
  placement: Placement | 'sheet'
  anchorWidth: number
}

export interface PopoverProps {
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  disabled?: boolean
  openOn?: 'press' | 'longPress'
  trigger: PressableProps<PopoverTriggerState>['children']
  triggerProps?: Omit<PressableProps<PopoverTriggerState>, 'children' | 'ref'>
  presentation?: 'popover' | 'sheet'
  side?: Placement
  align?: Align
  gap?: number
  padding?: number
  insets?: Insets
  backdropStyle?: StyleProp<ViewStyle>
  contentStyle?: StyleProp<ViewStyle>
  contentProps?: Omit<ViewProps, 'children' | 'style'>
  children?: ReactNode | ((state: PopoverContentState) => ReactNode)
}

type Anchor = ComponentRef<typeof NativePressable>

export function Popover({
  open, defaultOpen = false, onOpenChange, disabled, openOn = 'press', trigger, triggerProps, ...props
}: PopoverProps) {
  const [visible, setVisible] = useControllableState(open, defaultOpen, onOpenChange)
  const anchor = useRef<Anchor>(null)
  const unavailable = Boolean(disabled || triggerProps?.disabled)
  const expanded = visible && !unavailable
  useEffect(() => {
    if (unavailable) setVisible(false)
  }, [unavailable, setVisible, visible])
  const show = () => { if (!unavailable) setVisible(true) }
  const close = useCallback(() => setVisible(false), [setVisible])

  return (
    <>
      <StatefulPressable part="Popover.trigger"
        {...triggerProps}
        ref={anchor}
        collapsable={false}
        disabled={unavailable}
        getState={(state) => ({ ...state, open: expanded })}
        accessibilityState={{ ...triggerProps?.accessibilityState, expanded }}
        onPress={(event) => {
          triggerProps?.onPress?.(event)
          if (openOn === 'press') show()
        }}
        onLongPress={openOn === 'longPress' ? (event) => {
          triggerProps?.onLongPress?.(event)
          show()
        } : triggerProps?.onLongPress}
        onAccessibilityTap={triggerProps?.onAccessibilityTap ?? show}
      >{trigger}</StatefulPressable>
      {expanded && <FloatingContent {...props} anchor={anchor} close={close} />}
    </>
  )
}

interface FloatingProps extends Omit<PopoverProps, 'trigger'> {
  anchor: RefObject<Anchor | null>
  close: () => void
}

function FloatingContent({
  anchor, close, presentation = 'popover', side = 'bottom', align = 'center', gap = 6, padding = 8,
  insets = {}, backdropStyle, contentStyle, contentProps, children,
}: FloatingProps) {
  const { width, height } = useWindowDimensions()
  const viewport = useRef<ComponentRef<typeof View>>(null)
  const [bounds, setBounds] = useState<{ window: Rect; anchor: Rect }>()
  const [content, setContent] = useState<{ width: number; height: number }>()
  const sheet = presentation === 'sheet'
  const sequence = useRef(0)
  const measure = useCallback(() => {
    const id = ++sequence.current
    viewport.current?.measureInWindow((x, y, w, h) => {
      if (!w || !h) return
      const window = { x, y, width: w, height: h }
      anchor.current?.measureInWindow((ax, ay, aw, ah) => {
        if (sequence.current === id) setBounds({ window, anchor: { x: ax, y: ay, width: aw, height: ah } })
      })
    })
  }, [anchor])

  useLayoutEffect(() => {
    measure()
    return () => { sequence.current++ }
  }, [measure, width, height])

  const position = bounds && placePopover(bounds.anchor, bounds.window, content ?? { width: 0, height: 0 },
    side, align, gap, padding, insets, I18nManager.isRTL)
  const { placement = side, ...coordinates } = position ?? {}
  const layout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout
    setContent((current) => current?.width === width && current.height === height ? current : { width, height })
    contentProps?.onLayout?.(event)
  }
  const sheetLayout = {
    bottom: insets.bottom ?? 0, start: insets.left ?? 0, end: insets.right ?? 0,
    maxHeight: Math.max(0, (bounds?.window.height ?? height) - padding - (insets.top ?? 0) - (insets.bottom ?? 0)),
  }

  return (
    <Modal visible transparent onRequestClose={close} onShow={measure}>
      <ViewportPart ref={viewport} collapsable={false} onLayout={measure} style={{ flex: 1 }}>
        <Pressable part="Popover.backdrop" accessible={false} importantForAccessibility="no" style={[StyleSheet.absoluteFill, backdropStyle]} onPress={close} />
        <ContentPart
          {...contentProps}
          accessibilityViewIsModal
          onAccessibilityEscape={contentProps?.onAccessibilityEscape ?? close}
          onLayout={layout}
          style={[
            contentStyle, { position: 'absolute' },
            sheet ? sheetLayout : coordinates,
            !sheet && (!position || !content) && { opacity: 0, maxWidth: width - 2 * padding },
          ]}
        >
          {typeof children === 'function'
            ? children({ close, placement: sheet ? 'sheet' : placement, anchorWidth: bounds?.anchor.width ?? 0 })
            : children}
        </ContentPart>
      </ViewportPart>
    </Modal>
  )
}
