export interface AnimatedFormat {
  positive: [string, string]
  negative: [string, string]
  decimal: string
  group: string
  primaryGroup: number
  secondaryGroup: number
  minGroupingLength: number
  minFraction: number
  maxFraction: number
  minInteger: number
  multiplier: number
  numerals: string[]
}

export function numberParts(formatter: Intl.NumberFormat, value: number, numerals: string[], decimal: string): Intl.NumberFormatPart[] {
  if (typeof formatter.formatToParts === 'function') return formatter.formatToParts(value)

  // Hermes on iOS exposes the formatted string without its parts.
  const text = formatter.format(value)
  const characters = Array.from(text)
  const isDigit = (character: string) => numerals.includes(character)
  const first = characters.findIndex(isDigit)
  if (first < 0) return [{ type: 'literal', value: text }]
  let last = characters.length - 1
  while (!isDigit(characters[last])) last -= 1

  const parts: Intl.NumberFormatPart[] = []
  if (first > 0) parts.push({ type: 'literal', value: characters.slice(0, first).join('') })
  let digitType: 'integer' | 'fraction' = 'integer'
  for (let start = first; start <= last;) {
    const digits = isDigit(characters[start])
    let end = start + 1
    while (end <= last && isDigit(characters[end]) === digits) end += 1
    const partValue = characters.slice(start, end).join('')
    if (digits) parts.push({ type: digitType, value: partValue })
    else if (partValue === decimal) {
      parts.push({ type: 'decimal', value: partValue })
      digitType = 'fraction'
    } else parts.push({ type: 'group', value: partValue })
    start = end
  }
  if (last < characters.length - 1) parts.push({ type: 'literal', value: characters.slice(last + 1).join('') })
  return parts
}

export function prepareNumberFormat(formatter: Intl.NumberFormat): AnimatedFormat {
  const resolved = formatter.resolvedOptions()
  const multiplier = resolved.style === 'percent' ? 100 : 1
  const digitFormatter = new Intl.NumberFormat(resolved.locale, {
    useGrouping: false, numberingSystem: resolved.numberingSystem,
  })
  const numerals = Array.from({ length: 10 }, (_, digit) => digitFormatter.format(digit))
  const decimal = typeof formatter.formatToParts === 'function'
    ? '.' : digitFormatter.format(1.1).split(numerals[1])[1] || '.'
  const describe = (value: number) => numberParts(formatter, value / multiplier, numerals, decimal)
  const positive = describe(123456789.125)
  const negative = describe(-123456789.125)
  const numericParts = new Set(['integer', 'group', 'decimal', 'fraction'])
  const affixes = (parts: Intl.NumberFormatPart[]): [string, string] => {
    const start = parts.findIndex((part) => numericParts.has(part.type))
    const end = parts.length - 1 - [...parts].reverse().findIndex((part) => numericParts.has(part.type))
    return start < 0 ? ['', ''] : [
      parts.slice(0, start).map((part) => part.value).join(''),
      parts.slice(end + 1).map((part) => part.value).join(''),
    ]
  }
  const groups = positive.filter((part) => part.type === 'integer').map((part) => Array.from(part.value).length)
  let minGroupingLength = 1
  while (minGroupingLength <= 9 && !describe(10 ** (minGroupingLength - 1))
    .some((part) => part.type === 'group')) minGroupingLength += 1

  return {
    positive: affixes(positive), negative: affixes(negative),
    decimal: positive.find((part) => part.type === 'decimal')?.value ?? decimal,
    group: positive.find((part) => part.type === 'group')?.value ?? '',
    primaryGroup: groups.at(-1) ?? 3,
    secondaryGroup: groups.at(-2) ?? groups.at(-1) ?? 3,
    minGroupingLength,
    minFraction: resolved.minimumFractionDigits ?? 0,
    maxFraction: resolved.maximumFractionDigits ?? 0,
    minInteger: resolved.minimumIntegerDigits ?? 1,
    multiplier, numerals,
  }
}

export function formatIntermediate(value: number, format: AnimatedFormat) {
  'worklet'
  const scaled = Math.abs(value * format.multiplier)
  if (!Number.isFinite(scaled) || scaled >= 1e21) return String(value)
  const [integer, fraction = ''] = scaled.toFixed(format.maxFraction).split('.')
  let whole = integer.padStart(format.minInteger, '0')
  let decimal = fraction
  while (decimal.length > format.minFraction && decimal.endsWith('0')) decimal = decimal.slice(0, -1)

  if (format.group && whole.length >= format.minGroupingLength) {
    let split = whole.length - format.primaryGroup
    while (split > 0) {
      whole = whole.slice(0, split) + format.group + whole.slice(split)
      split -= format.secondaryGroup
    }
  }

  const source = whole + (decimal ? format.decimal + decimal : '')
  const localized = source.replace(/[0-9]/g, (digit) => format.numerals[Number(digit)] ?? digit)
  const [prefix, suffix] = value < 0 || Object.is(value, -0) ? format.negative : format.positive
  return prefix + localized + suffix
}

export function digitSlots(parts: Intl.NumberFormatPart[], numerals: string[]) {
  const total = parts.filter((part) => part.type === 'integer').reduce((sum, part) => sum + Array.from(part.value).length, 0)
  let integer = total
  let fraction = 0
  return parts.flatMap((part, index) => {
    if (part.type !== 'integer' && part.type !== 'fraction') {
      return [{ key: part.type + '-' + index, text: part.value, digit: -1 }]
    }
    return Array.from(part.value, (text) => ({
      text,
      digit: numerals.indexOf(text),
      key: part.type === 'integer' ? 'integer-' + --integer : 'fraction-' + fraction++,
    }))
  })
}
