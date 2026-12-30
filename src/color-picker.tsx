import { useState } from 'react'
import type { ReactNode } from 'react'
import { colorToHex, normalizeColor, parseHexColor } from './internal/color.js'
import type { ColorChannels } from './internal/color.js'
import { useControllableState } from './internal/state.js'

export { colorToHex, parseHexColor }
export type { ColorChannels }
export type ColorChannel = keyof ColorChannels

export interface ColorPickerState {
  value: string
  channels: ColorChannels
  disabled: boolean
  setColor: (hex: string) => void
  setChannels: (changes: Partial<ColorChannels>) => void
  channel: (name: ColorChannel) => {
    min: number; max: number; value: number; disabled: boolean; onValueChange: (value: number) => void
  }
  swatch: (hex: string, label: string) => {
    accessibilityRole: 'radio'; accessibilityLabel: string; accessibilityState: { checked: boolean }
    disabled: boolean; onPress: () => void
  }
}

export interface ColorPickerOptions {
  value?: string
  defaultValue?: string
  onValueChange?: (hex: string) => void
  disabled?: boolean
}
export interface ColorPickerProps extends ColorPickerOptions {
  children: (state: ColorPickerState) => ReactNode
}

export function useColorPicker({
  value, defaultValue = '#000000', onValueChange, disabled = false,
}: ColorPickerOptions = {}): ColorPickerState {
  const [hex, setHex] = useControllableState(value, defaultValue, onValueChange)
  const parsed = parseHexColor(hex) ?? { hue: 0, saturation: 0, brightness: 0, alpha: 100 }
  const current = colorToHex(parsed)
  // Gray has no unique hue, and black has no unique saturation. Preserve the
  // user's channel choices until the owner selects a different color.
  const [draft, setDraft] = useState<ColorChannels>()
  const channels = draft && colorToHex(draft) === current ? draft : parsed
  const apply = (next: ColorChannels | null) => {
    if (disabled || !next) return
    const normalized = normalizeColor(next)
    const result = colorToHex(normalized)
    setDraft(normalized)
    if (result !== current) setHex(result)
  }
  const setChannels = (changes: Partial<ColorChannels>) => apply({ ...channels, ...changes })
  return {
    value: current, channels, disabled, setChannels, setColor: (color) => apply(parseHexColor(color)),
    channel: (name) => ({
      min: 0, max: name === 'hue' ? 360 : 100, value: channels[name], disabled,
      onValueChange: (next) => setChannels({ [name]: next }),
    }),
    swatch: (color, label) => {
      const match = parseHexColor(color)
      return {
        accessibilityRole: 'radio', accessibilityLabel: label,
        accessibilityState: { checked: match !== null && colorToHex(match) === current },
        disabled: disabled || !match, onPress: () => apply(match),
      }
    },
  }
}

export function ColorPicker({ children, ...options }: ColorPickerProps) {
  return <>{children(useColorPicker(options))}</>
}
