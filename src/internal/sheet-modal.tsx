import { createContext, useContext, useEffect, useImperativeHandle, useRef, useState } from 'react'
import type { ReactNode, Ref } from 'react'
import { Modal } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { BottomSheet } from './sheet.js'
import type { BottomSheetProps } from './sheet.js'
import type { BottomSheetMethods } from './sheet-context.js'

export interface BottomSheetModalMethods<Data = unknown> extends BottomSheetMethods {
  present: (data?: Data) => void
  dismiss: BottomSheetMethods['close']
}

export interface BottomSheetModalProps<Data = unknown> extends Omit<BottomSheetProps, 'ref' | 'children'> {
  ref?: Ref<BottomSheetModalMethods<Data>>
  name?: string
  enableDismissOnClose?: boolean
  onDismiss?: () => void
  children?: ReactNode | ((props: { data?: Data }) => ReactNode)
}

const ModalRegistry = createContext<Map<string, () => void> | null>(null)

export function BottomSheetModalProvider({ children }: { children: ReactNode }) {
  const entries = useRef(new Map<string, () => void>()).current
  return <ModalRegistry.Provider value={entries}>{children}</ModalRegistry.Provider>
}

export function useBottomSheetModal() {
  const registry = useContext(ModalRegistry)
  if (!registry) throw new Error('useBottomSheetModal must be inside BottomSheetModalProvider')
  return {
    dismiss: (name?: string) => {
      if (name !== undefined) registry.get(name)?.()
      else Array.from(registry.values()).at(-1)?.()
    },
    dismissAll: () => registry.forEach((dismiss) => dismiss()),
  }
}

export function BottomSheetModal<Data>({
  ref, name, index = 0, enableDismissOnClose = true, onDismiss, onClose, children, ...props
}: BottomSheetModalProps<Data>) {
  const registry = useContext(ModalRegistry)
  const sheet = useRef<BottomSheetMethods>(null)
  const generation = useRef(0)
  const closing = useRef<'dismiss' | 'close' | null>(null)
  const [presentation, setPresentation] = useState<{ id: number; data?: Data } | null>(null)

  const dismiss: BottomSheetMethods['close'] = (config) => {
    closing.current = 'dismiss'
    if (sheet.current) sheet.current.forceClose(config)
    else setPresentation(null)
  }
  const onSheetClose = () => {
    if (presentation?.id !== generation.current) return
    const remove = closing.current === 'dismiss' || enableDismissOnClose
    closing.current = 'close'
    onClose?.()
    if (presentation.id !== generation.current) return
    closing.current = null
    if (!remove) return
    generation.current++
    setPresentation(null)
    onDismiss?.()
  }

  useEffect(() => () => { generation.current++ }, [])

  useEffect(() => {
    if (!registry || !name || !presentation) return
    registry.set(name, dismiss)
    return () => { registry.delete(name) }
  }, [registry, name, presentation])

  useImperativeHandle(ref, () => ({
    present: (data) => {
      // forceClose cannot be interrupted. A replacement needs its own sheet,
      // and the old animation may still have a JS callback waiting to run.
      if (!sheet.current || closing.current) generation.current++
      else sheet.current.snapToIndex(index)
      closing.current = null
      setPresentation({ id: generation.current, data })
    },
    dismiss,
    close: (config) => { closing.current ??= 'close'; sheet.current?.close(config) },
    forceClose: (config) => { closing.current ??= 'close'; sheet.current?.forceClose(config) },
    collapse: (config) => sheet.current?.collapse(config),
    expand: (config) => sheet.current?.expand(config),
    snapToIndex: (next, config) => sheet.current?.snapToIndex(next, config),
    snapToPosition: (position, config) => sheet.current?.snapToPosition(position, config),
  }))

  if (!presentation) return null
  return (
    <Modal transparent visible animationType="none" onRequestClose={() => dismiss()}>
      <GestureHandlerRootView style={{ flex: 1 }} accessibilityViewIsModal>
        <BottomSheet key={presentation.id} {...props} ref={sheet} index={index} onClose={onSheetClose}>
          {typeof children === 'function' ? children({ data: presentation.data }) : children}
        </BottomSheet>
      </GestureHandlerRootView>
    </Modal>
  )
}
