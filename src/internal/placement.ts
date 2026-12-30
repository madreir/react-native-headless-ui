import { clamp } from './geometry.js'

export interface Rect {
  x: number
  y: number
  width: number
  height: number
}

export type Insets = Partial<Record<'top' | 'bottom' | 'left' | 'right', number>>
export type Placement = 'top' | 'bottom'
export type Align = 'start' | 'center' | 'end'

/** All coordinates, including the modal's origin, are window-relative. */
export function placePopover(
  anchor: Rect, window: Rect, content: Pick<Rect, 'width' | 'height'>,
  side: Placement, align: Align, gap: number, padding: number, insets: Insets, rtl: boolean,
) {
  const left = padding + (insets.left ?? 0)
  const right = window.width - padding - (insets.right ?? 0)
  const top = padding + (insets.top ?? 0)
  const bottom = window.height - padding - (insets.bottom ?? 0)
  const x = anchor.x - window.x
  const y = anchor.y - window.y
  const above = clamp(y - gap, top, bottom)
  const below = clamp(y + anchor.height + gap, top, bottom)
  const available = { top: above - top, bottom: bottom - below }
  const opposite = side === 'top' ? 'bottom' : 'top'
  const placement = content.height > available[side] && available[opposite] > available[side] ? opposite : side
  const maxWidth = Math.max(0, right - left)
  const maxHeight = Math.max(0, available[placement])
  const width = Math.min(maxWidth, content.width)
  const height = Math.min(maxHeight, content.height)
  const factor = align === 'center' ? 0.5 : (align === 'start') === rtl ? 1 : 0
  return {
    left: clamp(x + (anchor.width - width) * factor, left, right - width),
    top: placement === 'top' ? above - height : below,
    maxHeight, maxWidth, placement,
  }
}
