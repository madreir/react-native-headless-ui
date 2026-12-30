import { useState } from 'react'
import type { ReactNode } from 'react'
import { ScrollView, Text, View } from 'react-native'
import type { StyleProp, ViewStyle } from 'react-native'
import { Calendar } from './calendar.js'
import type { CalendarProps } from './calendar.js'
import { Dialog, DialogBackdrop, DialogContent } from './dialog.js'
import { selectableDay } from './internal/calendar.js'
import { useControllableState } from './internal/state.js'
import { Pressable, StatefulPressable } from './pressable.js'
import type { PressableProps, PressState } from './pressable.js'
import { createPart } from './internal/parts.js'

const ValuePart = createPart('DatePicker.value', 'Text', Text)
const ListPart = createPart('DatePicker.list', 'ScrollView', ScrollView)
const FooterPart = createPart('DatePicker.footer', 'View', View)
const CancelLabelPart = createPart('DatePicker.cancelLabel', 'Text', Text)
const ConfirmLabelPart = createPart('DatePicker.confirmLabel', 'Text', Text)

export type DatePickerTriggerState = PressState & { open: boolean; value: string | null }
export interface DatePickerFooterState {
  draft: string | null
  canConfirm: boolean
  cancel: () => void
  confirm: () => void
}

export interface DatePickerProps {
  accessibilityLabel: string
  value?: string | null
  defaultValue?: string | null
  onValueChange?: (date: string) => void
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  disabled?: boolean
  placeholder?: string
  confirmLabel?: string
  cancelLabel?: string
  triggerProps?: Omit<PressableProps<DatePickerTriggerState>, 'children'>
  calendarProps?: Omit<CalendarProps, 'value' | 'defaultValue' | 'onValueChange'>
  contentStyle?: StyleProp<ViewStyle>
  backdropStyle?: StyleProp<ViewStyle>
  renderValue?: (state: DatePickerTriggerState) => ReactNode
  renderFooter?: (state: DatePickerFooterState) => ReactNode
}

export function DatePicker({
  accessibilityLabel, value, defaultValue = null, onValueChange, open, defaultOpen = false, onOpenChange,
  disabled, placeholder = 'Choose date', confirmLabel = 'Apply', cancelLabel = 'Cancel',
  triggerProps, calendarProps, contentStyle, backdropStyle, renderValue, renderFooter,
}: DatePickerProps) {
  const [selected, setSelected] = useControllableState<string | null>(value, defaultValue, (next) => {
    if (next !== null) onValueChange?.(next)
  })
  const [visible, setVisible] = useControllableState(open, defaultOpen, onOpenChange)
  const locked = Boolean(disabled || triggerProps?.disabled)
  const expanded = visible && !locked
  const label = selected ?? placeholder

  return (
    <>
      <StatefulPressable part="DatePicker.trigger"
        {...triggerProps}
        getState={(state) => ({ ...state, open: expanded, value: selected })}
        disabled={locked} accessibilityLabel={triggerProps?.accessibilityLabel ?? accessibilityLabel + ', ' + label}
        accessibilityState={{ ...triggerProps?.accessibilityState, expanded }}
        onPress={(event) => { triggerProps?.onPress?.(event); setVisible(true) }}
      >
        {renderValue ?? <ValuePart>{label}</ValuePart>}
      </StatefulPressable>
      {expanded && (
        <Dialog open onOpenChange={setVisible}>
          <DialogBackdrop style={backdropStyle} />
          <DialogContent style={[{ maxHeight: '90%' }, contentStyle]}>
            <ListPart style={{ flexGrow: 0 }} keyboardShouldPersistTaps="handled">
              <DateDraft
                initial={selected} calendarProps={calendarProps} renderFooter={renderFooter}
                confirmLabel={confirmLabel} cancelLabel={cancelLabel}
                onCancel={() => setVisible(false)}
                onConfirm={(next) => { setSelected(next); setVisible(false) }}
              />
            </ListPart>
          </DialogContent>
        </Dialog>
      )}
    </>
  )
}

interface DateDraftProps extends Pick<DatePickerProps, 'calendarProps' | 'renderFooter' | 'confirmLabel' | 'cancelLabel'> {
  initial: string | null
  onCancel: () => void
  onConfirm: (date: string) => void
}

function DateDraft({ initial, calendarProps, renderFooter, confirmLabel, cancelLabel, onCancel, onConfirm }: DateDraftProps) {
  const [draft, setDraft] = useState(initial)
  const { min, max, isDateDisabled, disabled } = calendarProps ?? {}
  const canConfirm = !disabled && selectableDay(draft, min, max, isDateDisabled)
  const confirm = () => { if (canConfirm) onConfirm(draft) }
  return (
    <>
      <Calendar {...calendarProps} value={draft} onValueChange={setDraft} />
      {renderFooter ? renderFooter({ draft, canConfirm, cancel: onCancel, confirm }) : (
        <FooterPart style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Pressable part="DatePicker.cancel" onPress={onCancel}><CancelLabelPart>{cancelLabel}</CancelLabelPart></Pressable>
          <Pressable part="DatePicker.confirm" onPress={confirm} disabled={!canConfirm}><ConfirmLabelPart>{confirmLabel}</ConfirmLabelPart></Pressable>
        </FooterPart>
      )}
    </>
  )
}
