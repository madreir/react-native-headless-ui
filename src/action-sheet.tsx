import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { ComponentType, ReactNode } from 'react'
import { Text, View } from 'react-native'
import type { TextStyle, StyleProp, ViewStyle } from 'react-native'
import { BottomSheetBackdrop } from './internal/sheet.js'
import type { BottomSheetBackdropProps } from './internal/sheet.js'
import { BottomSheetModal } from './internal/sheet-modal.js'
import type { BottomSheetModalMethods, BottomSheetModalProps } from './internal/sheet-modal.js'
import { BottomSheetScrollView } from './internal/sheet-scrollables.js'
import { StatefulPressable } from './pressable.js'
import type { PressState } from './pressable.js'
import { useControllableState } from './internal/state.js'
import { useRequest } from './internal/request.js'
import { useAnimationState } from './internal/animation.js'
import type { StateAnimation } from './internal/animation.js'
import { createPart } from './internal/parts.js'

const ItemLabelPart = createPart('ActionSheet.itemLabel', 'Text', Text)
const RootPart = createPart('ActionSheet.root', 'View', View)
const TitlePart = createPart('ActionSheet.title', 'Text', Text)
const MessagePart = createPart('ActionSheet.message', 'Text', Text)

export interface ActionSheetItem {
  id: string
  label: string
  onSelect: () => void | Promise<void>
  destructive?: boolean
  disabled?: boolean
  closeOnSelect?: boolean
}

export type ActionSheetItemState = PressState & { pending: boolean; destructive: boolean }
export interface ActionSheetState {
  open: boolean
  pending: string | null
}

export interface ActionSheetProps {
  animation?: StateAnimation<ActionSheetState>
  itemAnimation?: (item: ActionSheetItem) => StateAnimation<ActionSheetItemState> | undefined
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
  contentStyle, titleStyle, messageStyle, itemStyle, labelStyle, renderItem, sheetProps, animation, itemAnimation,
}: ActionSheetProps) {
  const [visible, setVisible] = useControllableState(open, defaultOpen, onOpenChange)
  const [pending, setPending] = useState<string | null>(null)
  const request = useRequest()
  const modal = useRef<BottomSheetModalMethods>(null)
  useAnimationState(animation, { open: visible, pending })
  const Root = animation?.hosts.View ?? View
  const Label = animation?.hosts.Text ?? Text

  useLayoutEffect(() => {
    setPending(null)
    return request.abort
  }, [request, visible])

  useLayoutEffect(() => {
    if (pending === null || actions.some((action) => action.id === pending && !action.disabled)) return
    request.abort()
    setPending(null)
  }, [actions, pending, request])

  useEffect(() => {
    if (visible) modal.current?.present()
    else modal.current?.dismiss()
  }, [visible])

  const select = async (action: ActionSheetItem) => {
    if (!visible || action.disabled) return
    const signal = request.begin()
    if (!signal) return
    setPending(action.id)
    try {
      await action.onSelect()
    } catch (error) {
      if (request.finish(signal)) {
        setPending(null)
        onActionError?.(error, action)
      }
      return
    }
    if (!request.finish(signal)) return
    setPending(null)
    if (action.closeOnSelect !== false) setVisible(false)
  }

  const renderAction = (action: ActionSheetItem, isCancel = false) => {
    const busy = !isCancel && pending === action.id
    const getState = (state: PressState): ActionSheetItemState => ({
      ...state, pending: busy, destructive: Boolean(action.destructive),
    })
    const itemBinding = itemAnimation?.(action)
    const ItemLabel = itemBinding?.hosts.Text ?? Label
    return (
      <StatefulPressable part="ActionSheet.item"
        key={isCancel ? 'cancel' : 'item-' + action.id}
        animation={itemBinding}
        animatedHost={animation?.hosts.Pressable}
        getState={getState}
        accessibilityLabel={action.label}
        accessibilityState={{ busy }}
        disabled={!visible || action.disabled || pending !== null}
        style={itemStyle}
        onPress={() => isCancel ? setVisible(false) : void select(action)}
      >
        {(state) => renderItem?.(action, state) ?? (
          <ItemLabelPart host={ItemLabel} style={typeof labelStyle === 'function' ? labelStyle(state) : labelStyle}>
            {action.label}
          </ItemLabelPart>
        )}
      </StatefulPressable>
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
        <RootPart host={Root} style={contentStyle}>
          {title ? <TitlePart host={Label} accessibilityRole="header" style={titleStyle}>{title}</TitlePart> : null}
          {message ? <MessagePart host={Label} style={messageStyle}>{message}</MessagePart> : null}
          {actions.map((action) => renderAction(action))}
          {cancelLabel ? renderAction({ id: 'cancel', label: cancelLabel, onSelect: () => {} }, true) : null}
        </RootPart>
      </BottomSheetScrollView>
    </BottomSheetModal>
  )
}
