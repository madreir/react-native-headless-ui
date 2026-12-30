import { createContext, useContext } from 'react'
import type { ReactNode } from 'react'
import { Modal, Platform, StyleSheet, View } from 'react-native'
import type { ModalProps, StyleProp, ViewProps, ViewStyle } from 'react-native'
import { Pressable, StatefulPressable } from './pressable.js'
import type { PressableProps, PressState } from './pressable.js'
import { useControllableState } from './internal/state.js'
import { useAnimationState } from './internal/animation.js'
import type { StateAnimation } from './internal/animation.js'
import { createPart } from './internal/parts.js'

const RootPart = createPart('Dialog.root', 'View', View)
const ContentPart = createPart('Dialog.content', 'View', View)

export interface DialogState {
  open: boolean
}

type TriggerProps = PressableProps<PressState & DialogState>
const DialogContext = createContext<ReturnType<typeof useDialog> | null>(null)

export interface DialogOptions {
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  dismissible?: boolean
}

export interface DialogProps extends Omit<ModalProps, 'visible' | 'transparent' | 'onRequestClose' | 'children'>, DialogOptions {
  animation?: StateAnimation<DialogState>
  trigger?: TriggerProps['children']
  triggerProps?: Omit<TriggerProps, 'children'>
  children?: ReactNode
  containerStyle?: StyleProp<ViewStyle>
}

export function useDialog({ open, defaultOpen = false, onOpenChange, dismissible = true }: DialogOptions = {}) {
  const [visible, setVisible] = useControllableState(open, defaultOpen, onOpenChange)
  const show = () => setVisible(true)
  const close = () => setVisible(false)
  const dismiss = () => { if (dismissible) close() }
  const triggerProps = {
    accessibilityRole: 'button', accessibilityState: { expanded: visible }, onPress: show,
  } as const
  const modalProps = { visible, transparent: true, onRequestClose: dismiss }
  const contentProps = { accessibilityViewIsModal: true, onAccessibilityEscape: dismiss }
  return { open: visible, show, close, dismiss, triggerProps, modalProps, contentProps }
}

export function Dialog({
  open, defaultOpen, onOpenChange, children, trigger, triggerProps, dismissible,
  containerStyle, animationType = 'none', animation, ...props
}: DialogProps) {
  const dialog = useDialog({ open, defaultOpen, onOpenChange, dismissible })
  useAnimationState(animation, { open: dialog.open })
  const Root = animation?.hosts.View ?? View

  return (
    <>
      {trigger != null && (
        <StatefulPressable part="Dialog.trigger"
          {...dialog.triggerProps} {...triggerProps}
          getState={(state) => ({ ...state, open: dialog.open })}
          accessibilityState={{ ...triggerProps?.accessibilityState, ...dialog.triggerProps.accessibilityState }}
          onPress={(event) => { triggerProps?.onPress?.(event); dialog.show() }}
        >{trigger}</StatefulPressable>
      )}
      <Modal {...props} {...dialog.modalProps} animationType={animationType}>
        <DialogContext.Provider value={dialog}>
          <RootPart host={Root} style={[styles.container, containerStyle]}>{children}</RootPart>
        </DialogContext.Provider>
      </Modal>
    </>
  )
}

export function DialogBackdrop({ style, onPress, ...props }: PressableProps) {
  const dismiss = useContext(DialogContext)?.dismiss
  return (
    <Pressable part="Dialog.backdrop"
      accessible={false}
      {...props}
      style={(state) => [StyleSheet.absoluteFill, typeof style === 'function' ? style(state) : style]}
      onPress={(event) => { onPress?.(event); dismiss?.() }}
    />
  )
}

export function DialogContent({ animation, ...props }: ViewProps & { animation?: StateAnimation<DialogState> }) {
  const webProps = Platform.OS === 'web' ? { role: 'dialog' as const, 'aria-modal': true } : {}
  const dialog = useContext(DialogContext)
  useAnimationState(animation, { open: dialog?.open ?? true })
  const Root = animation?.hosts.View ?? View
  return <ContentPart host={Root} {...dialog?.contentProps} {...props} {...webProps} accessibilityViewIsModal />
}

export function DialogClose({ onPress, ...props }: PressableProps) {
  const close = useContext(DialogContext)?.close
  return <Pressable part="Dialog.close" {...props} onPress={(event) => { onPress?.(event); close?.() }} />
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center' },
})
