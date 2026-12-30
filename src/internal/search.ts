function fold(text: string) {
  return text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
}

/** Stable ranking. Exact labels, prefixes, word prefixes and then other substring matches. */
export function rankItems<T extends { label: string; keywords?: readonly string[] }>(
  items: readonly T[], query: string,
): readonly T[] {
  const search = fold(query.trim())
  if (!search) return items
  const tokens = search.split(/\s+/)
  return items.flatMap((item) => {
    const label = fold(item.label)
    const haystack = fold([item.label, ...item.keywords ?? []].join(' '))
    if (!tokens.every((token) => haystack.includes(token))) return []
    const score = label === search ? 0 : label.startsWith(search) ? 1 :
      label.split(/\s+/).some((word) => word.startsWith(search)) ? 2 : label.includes(search) ? 3 : 4
    return [{ item, score }]
  }).sort((a, b) => a.score - b.score).map(({ item }) => item)
}

export interface HighlightPart {
  text: string
  match: boolean
}

export function highlightParts(text: string, query: string | readonly string[]): HighlightPart[] {
  const words = (typeof query === 'string' ? [query] : query).map((word) => fold(word.trim())).filter(Boolean)
  if (!words.length) return [{ text, match: false }]
  // Offsets in folded text can diverge from UTF-16 offsets in the original (e.g. combining accents).
  const offsets: number[] = []
  let normalized = ''
  let offset = 0
  for (const point of text) {
    const part = fold(point)
    for (let i = 0; i < part.length; i++) offsets.push(offset)
    normalized += part
    offset += point.length
  }
  offsets.push(text.length)
  const spans: HighlightPart[] = []
  let start = 0
  let cursor = 0
  while (cursor < normalized.length) {
    let length = 0
    for (const word of words) {
      if (word.length > length && normalized.startsWith(word, cursor)) length = word.length
    }
    if (!length) {
      cursor++
      continue
    }
    if (offsets[cursor] > start) spans.push({ text: text.slice(start, offsets[cursor]), match: false })
    const end = offsets[cursor + length]
    spans.push({ text: text.slice(offsets[cursor], end), match: true })
    start = end
    cursor += length
  }
  if (start < text.length || !spans.length) spans.push({ text: text.slice(start), match: false })
  return spans
}
