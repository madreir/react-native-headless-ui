import { useEffect, useRef, useState } from 'react'
import type { ComponentType, ReactNode } from 'react'
import { Text, View } from 'react-native'
import type { TextStyle, StyleProp, ViewStyle } from 'react-native'
import { BottomSheetBackdrop } from './internal/sheet.js'
import type { BottomSheetBackdropProps } from './internal/sheet.js'
import { BottomSheetModal } from './internal/sheet-modal.js'
import type { BottomSheetModalMethods, BottomSheetModalProps } from './internal/sheet-modal.js'
import { BottomSheetScrollView } from './internal/sheet-scrollables.js'
import { Pressable } from './pressable.js'
import type { PressState } from './pressable.js'
import { useControllableState } from './internal/state.js'

export interface ActionSheetItem {
  id: string
  label: string
  onSelect: () => void | Promise<void>
  destructive?: boolean
  disabled?: boolean
  closeOnSelect?: boolean
}

export type ActionSheetItemState = PressState & { pending: boolean; destructive: boolean }
export interface ActionSheetProps {
  actions: readonly ActionSheetItem[]
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  onActionError?: (error: unknown, action: ActionSheetItem) => void
  title?: string
  message?: string
  cancelLabel?: string
  contentStyle?: StyleProp<ViewStyle>
  titleStyle?: StyleProp<TextStyle>
  messageStyle?: StyleProp<TextStyle>
  itemStyle?: StyleProp<ViewStyle> | ((state: ActionSheetItemState) => StyleProp<ViewStyle>)
  labelStyle?: StyleProp<TextStyle> | ((state: ActionSheetItemState) => StyleProp<TextStyle>)
  renderItem?: (action: ActionSheetItem, state: ActionSheetItemState) => ReactNode
  sheetProps?: Omit<BottomSheetModalProps, 'ref' | 'children'>
}

const defaultBackdrop: ComponentType<BottomSheetBackdropProps> = (props) => (
  <BottomSheetBackdrop {...props} />
)

export function ActionSheet({
  actions, open, defaultOpen = false, onOpenChange, onActionError, title, message, cancelLabel,
  contentStyle, titleStyle, messageStyle, itemStyle, labelStyle, renderItem, sheetProps,
}: ActionSheetProps) {
  const [visible, setVisible] = useControllableState(open, defaultOpen, onOpenChange)
  const [pending, setPending] = useState<string | null>(null)
  const lock = useRef(false)
  const modal = useRef<BottomSheetModalMethods>(null)

  useEffect(() => {
    if (visible) modal.current?.present()
    else modal.current?.dismiss()
  }, [visible])

  const select = async (action: ActionSheetItem) => {
    if (action.disabled || lock.current) return
    lock.current = true
    setPending(action.id)
    try {
      await action.onSelect()
      if (action.closeOnSelect !== false) setVisible(false)
    } catch (error) {
      onActionError?.(error, action)
    } finally {
      lock.current = false
      setPending(null)
    }
  }

  const renderAction = (action: ActionSheetItem, onSelect: () => void) => {
    const getState = (state: PressState): ActionSheetItemState => ({
      ...state, pending: pending === action.id, destructive: Boolean(action.destructive),
    })
    return (
      <Pressable
        key={action.id}
        accessibilityLabel={action.label}
        accessibilityState={{ busy: pending === action.id }}
        disabled={action.disabled || pending !== null}
        style={(state) => typeof itemStyle === 'function' ? itemStyle(getState(state)) : itemStyle}
        onPress={onSelect}
      >
        {(state) => renderItem?.(action, getState(state)) ?? (
          <Text style={typeof labelStyle === 'function' ? labelStyle(getState(state)) : labelStyle}>
            {action.label}
          </Text>
        )}
      </Pressable>
    )
  }

  return (
    <BottomSheetModal
      ref={modal}
      enablePanDownToClose
      backdropComponent={defaultBackdrop}
      {...sheetProps}
      onDismiss={() => { setVisible(false); sheetProps?.onDismiss?.() }}
    >
      <BottomSheetScrollView>
        <View style={contentStyle}>
          {title ? <Text accessibilityRole="header" style={titleStyle}>{title}</Text> : null}
          {message ? <Text style={messageStyle}>{message}</Text> : null}
          {actions.map((action) => renderAction(action, () => { void select(action) }))}
          {cancelLabel ? renderAction({ id: 'cancel', label: cancelLabel, onSelect: () => {} }, () => setVisible(false)) : null}
        </View>
      </BottomSheetScrollView>
    </BottomSheetModal>
  )
}
