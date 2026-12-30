import { clamp } from './geometry.js'

export type PageToken = number | 'before' | 'after'
const integer = (n: number) => Number.isFinite(n) ? Math.trunc(n) : 0
export function pageModel(count: number, page: number, siblings = 1, boundaries = 1) {
  const total = clamp(integer(count), 0, Number.MAX_SAFE_INTEGER)
  const current = total ? clamp(integer(page), 1, total) : 0
  const adjacent = clamp(integer(siblings), 0, 100)
  const edge = clamp(integer(boundaries), 1, 100)
  const pages = new Set<number>()
  const include = (from: number, to: number) => {
    for (let i = Math.max(1, from); i <= Math.min(total, to); i++) pages.add(i)
  }
  include(1, edge)
  include(current - adjacent, current + adjacent)
  include(total - edge + 1, total)
  const tokens: PageToken[] = []
  let previous = 0
  for (const value of [...pages].sort((a, b) => a - b)) {
    if (value - previous === 2) tokens.push(previous + 1)
    else if (value - previous > 2) tokens.push(value < current || value === current ? 'before' : 'after')
    tokens.push(value)
    previous = value
  }
  return { current, total, tokens }
}
