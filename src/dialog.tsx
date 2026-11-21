import { createContext, useContext } from 'react'
import type { ReactNode } from 'react'
import { Modal, Platform, StyleSheet, View } from 'react-native'
import type { ModalProps, StyleProp, ViewProps, ViewStyle } from 'react-native'
import { Pressable } from './pressable.js'
import type { PressableProps } from './pressable.js'
import { useControllableState } from './internal/state.js'

const DialogContext = createContext<(() => void) | null>(null)

export interface DialogProps extends Omit<ModalProps, 'visible' | 'transparent' | 'onRequestClose' | 'children'> {
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  children?: ReactNode
  containerStyle?: StyleProp<ViewStyle>
}

export function Dialog({
  open, defaultOpen = false, onOpenChange, children, containerStyle, animationType = 'none', ...props
}: DialogProps) {
  const [visible, setVisible] = useControllableState(open, defaultOpen, onOpenChange)
  const close = () => setVisible(false)

  return (
    <Modal {...props} transparent visible={visible} animationType={animationType} onRequestClose={close}>
      <DialogContext.Provider value={close}>
        <View style={[styles.container, containerStyle]}>{children}</View>
      </DialogContext.Provider>
    </Modal>
  )
}

export function DialogBackdrop({ style, onPress, ...props }: PressableProps) {
  const close = useContext(DialogContext)
  return (
    <Pressable
      accessible={false}
      {...props}
      style={(state) => [StyleSheet.absoluteFill, typeof style === 'function' ? style(state) : style]}
      onPress={(event) => { onPress?.(event); close?.() }}
    />
  )
}

export function DialogContent(props: ViewProps) {
  const webProps = Platform.OS === 'web' ? { role: 'dialog' as const, 'aria-modal': true } : {}
  const close = useContext(DialogContext)
  return <View {...props} {...webProps} accessibilityViewIsModal onAccessibilityEscape={props.onAccessibilityEscape ?? close ?? undefined} />
}

export function DialogClose({ onPress, ...props }: PressableProps) {
  const close = useContext(DialogContext)
  return <Pressable {...props} onPress={(event) => { onPress?.(event); close?.() }} />
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center' },
})
