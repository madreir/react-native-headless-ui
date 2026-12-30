import type { ReactNode } from 'react'
import { Text, View } from 'react-native'
import type { StyleProp, TextStyle, ViewProps, ViewStyle } from 'react-native'
import { codeLength, normalizeCode } from './internal/code.js'
import { useControllableState } from './internal/state.js'
import { StatefulPressable } from './pressable.js'
import type { PressableProps, PressState } from './pressable.js'
import { createPart } from './internal/parts.js'

const RootPart = createPart('PinPad.root', 'View', View)
const RowPart = createPart('PinPad.row', 'View', View)
const LabelPart = createPart('PinPad.label', 'Text', Text)

export type PinKey = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | 'delete' | 'clear'
export type PinKeyState = PressState & { key: PinKey }
export interface PinPadProps extends Omit<ViewProps, 'children'> {
  length?: number
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  onComplete?: (value: string) => void
  disabled?: boolean
  deleteLabel?: string
  clearLabel?: string
  keyStyle?: PressableProps<PinKeyState>['style']
  rowStyle?: StyleProp<ViewStyle>
  textStyle?: StyleProp<TextStyle>
  renderKey?: (state: PinKeyState) => ReactNode
  renderIndicator?: (state: { filled: number; length: number }) => ReactNode
}
const keys: PinKey[][] = [['1', '2', '3'], ['4', '5', '6'], ['7', '8', '9'], ['clear', '0', 'delete']]

export function PinPad({
  length = 4, value, defaultValue = '', onValueChange, onComplete, disabled, deleteLabel = 'Delete',
  clearLabel = 'Clear', keyStyle, rowStyle, textStyle, renderKey, renderIndicator, ...props
}: PinPadProps) {
  const size = codeLength(length)
  const [raw, setRaw] = useControllableState(value, defaultValue, onValueChange)
  const pin = normalizeCode(raw, size)
  const press = (key: PinKey) => {
    const next = key === 'clear' ? '' : key === 'delete' ? pin.slice(0, -1) : pin + key
    if (disabled || next.length > size || pin === next) return
    setRaw(next)
    if (next.length === size) onComplete?.(next)
  }
  return (
    <RootPart {...props}>
      {renderIndicator?.({ filled: pin.length, length: size })}
      {keys.map((row) => (
        <RowPart key={row[0]} style={[{ flexDirection: 'row', direction: 'ltr' }, rowStyle]}>
          {row.map((key) => {
            const label = key === 'clear' ? clearLabel : key === 'delete' ? deleteLabel : key
            const emptyAction = key === 'clear' || key === 'delete'
            return (
              <StatefulPressable part="PinPad.key"
                key={key} getState={(state) => ({ ...state, key })}
                accessibilityLabel={label}
                disabled={disabled || (emptyAction ? !pin : pin.length === size)}
                style={(state) => [{ flex: 1 }, typeof keyStyle === 'function' ? keyStyle(state) : keyStyle]}
                onPress={() => press(key)}
              >
                {(state) => renderKey ? renderKey(state) : <LabelPart style={textStyle}>{label}</LabelPart>}
              </StatefulPressable>
            )
          })}
        </RowPart>
      ))}
    </RootPart>
  )
}
