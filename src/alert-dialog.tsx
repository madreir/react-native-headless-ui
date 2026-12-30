import { useLayoutEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { Text } from 'react-native'
import type { StyleProp, ViewStyle } from 'react-native'
import { Dialog, DialogBackdrop, DialogContent } from './dialog.js'
import type { DialogProps } from './dialog.js'
import { Pressable } from './pressable.js'
import { useRequest } from './internal/request.js'
import { useControllableState } from './internal/state.js'
import { createPart } from './internal/parts.js'

const TitlePart = createPart('AlertDialog.title', 'Text', Text)
const DescriptionPart = createPart('AlertDialog.description', 'Text', Text)
const CancelLabelPart = createPart('AlertDialog.cancelLabel', 'Text', Text)
const ConfirmLabelPart = createPart('AlertDialog.confirmLabel', 'Text', Text)

export interface AlertDialogState {
  pending: boolean
  error: unknown
  confirm: () => void
  cancel: () => void
}

export interface AlertDialogProps extends Omit<DialogProps, 'children'> {
  title: string
  description?: string
  confirmLabel?: string
  cancelLabel?: string
  onConfirm: (signal: AbortSignal) => void | boolean | Promise<void | boolean>
  onCancel?: () => void
  onError?: (error: unknown) => void
  backdropStyle?: StyleProp<ViewStyle>
  contentStyle?: StyleProp<ViewStyle>
  children?: (state: AlertDialogState) => ReactNode
}

export function AlertDialog({
  open, defaultOpen = false, onOpenChange, title, description, confirmLabel = 'Confirm', cancelLabel = 'Cancel',
  onConfirm, onCancel, onError, backdropStyle, contentStyle, children, dismissible = false, ...props
}: AlertDialogProps) {
  const [visible, setVisible] = useControllableState(open, defaultOpen, onOpenChange)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const request = useRequest()
  useLayoutEffect(() => {
    setPending(false)
    setError(null)
    return request.abort
  }, [request, visible])

  const cancel = () => {
    if (request.isPending() || !visible) return
    setVisible(false)
    onCancel?.()
  }
  const confirm = async () => {
    if (!visible) return
    const signal = request.begin()
    if (!signal) return
    setPending(true)
    setError(null)
    let result: void | boolean
    try {
      result = await onConfirm(signal)
    } catch (reason) {
      if (request.finish(signal)) {
        setPending(false)
        setError(() => reason)
        onError?.(reason)
      }
      return
    }
    if (!request.finish(signal)) return
    setPending(false)
    if (result !== false) setVisible(false)
  }

  return (
    <Dialog
      {...props} open={visible} dismissible={dismissible && !pending}
      onOpenChange={(next) => next ? setVisible(true) : cancel()}
    >
      <DialogBackdrop style={backdropStyle} />
      <DialogContent accessibilityLabel={title} accessibilityState={{ busy: pending }} style={contentStyle}>
        {children ? children({ confirm: () => { void confirm() }, cancel, pending, error }) : (
          <>
            <TitlePart accessibilityRole="header">{title}</TitlePart>
            {description && <DescriptionPart>{description}</DescriptionPart>}
            <Pressable part="AlertDialog.cancel" disabled={pending} onPress={cancel}><CancelLabelPart>{cancelLabel}</CancelLabelPart></Pressable>
            <Pressable part="AlertDialog.confirm" disabled={pending} onPress={() => { void confirm() }} accessibilityState={{ busy: pending }}>
              <ConfirmLabelPart>{confirmLabel}</ConfirmLabelPart>
            </Pressable>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
