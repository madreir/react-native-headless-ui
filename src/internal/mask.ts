import { asciiDigits } from './code.js'

type Slot = { prefix: string; accepts: RegExp }
type Pattern = { slots: Slot[]; tail: string }
type Display = { raw: string; text: string; positions: number[]; complete: boolean }
type Selection = { start: number; end?: number }

export function compileMask(pattern: string): Pattern {
  const slots: Slot[] = []
  let literal = ''
  let escape = false
  for (const token of pattern) {
    if (escape) {
      literal += token
      escape = false
    } else if (token === '\\') {
      escape = true
    } else if (token === '#' || token === 'A' || token === '*') {
      slots.push({ prefix: literal, accepts: token === '#' ? /[0-9]/ : token === 'A' ? /[A-Za-z]/ : /[A-Za-z0-9]/ })
      literal = ''
    } else {
      literal += token
    }
  }
  return { slots, tail: literal + (escape ? '\\' : '') }
}

export function projectMask(value: string, { slots, tail }: Pattern): Display {
  let text = ''
  let raw = ''
  const positions: number[] = []
  for (const char of asciiDigits(value)) {
    const slot = slots[raw.length]
    if (!slot) break
    if (!slot.accepts.test(char)) continue
    text += slot.prefix
    positions.push(text.length)
    text += char
    raw += char
  }
  const complete = raw.length > 0 && raw.length === slots.length
  return { raw, text: complete ? text + tail : text, positions, complete }
}

// Diff the native text against the last display. Re-parsing the whole display
// would turn literal digits (such as a country code) into new input.
export function editMask(previous: Display, next: string, pattern: Pattern, selection?: Selection) {
  const { text, raw, positions } = previous
  let start = 0
  while (start < text.length && text[start] === next[start]) start++
  if (selection && selection.start < start && next.endsWith(text.slice(selection.end ?? selection.start))) start = selection.start
  let end = text.length
  let newEnd = next.length
  while (end > start && newEnd > start && text[end - 1] === next[newEnd - 1]) {
    end--
    newEnd--
  }
  let from = positions.filter((position) => position < start).length
  let to = positions.filter((position) => position < end).length
  if (from === to && start === newEnd && start < end) {
    // Deleting just a separator should delete the adjacent editable character.
    if (selection?.start === start && (selection.end ?? start) === start && to < raw.length) to++
    else from = Math.max(0, from - 1)
  }

  let inserted = ''
  const paste = asciiDigits(next.slice(start, newEnd))
  for (let i = 0; i < paste.length; i++) {
    const slot = pattern.slots[from + inserted.length]
    if (!slot) break
    if (slot.prefix && paste.startsWith(slot.prefix, i)) i += slot.prefix.length
    if (i < paste.length && slot.accepts.test(paste[i])) inserted += paste[i]
  }
  const display = projectMask(raw.slice(0, from) + inserted + raw.slice(to), pattern)
  const caret = display.positions[from + inserted.length] ?? display.text.length
  return { ...display, caret }
}
