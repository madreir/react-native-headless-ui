export type TagRejection = 'duplicate' | 'invalid' | 'limit'

export function insertTags(
  current: readonly string[], input: readonly string[], limit: number, validate?: (tag: string) => boolean,
) {
  const tags = [...current]
  const seen = new Set(current.map((tag) => tag.trim().toLowerCase()))
  const rejected: { tag: string; reason: TagRejection }[] = []
  for (const raw of input) {
    const tag = raw.trim()
    if (!tag) continue
    const key = tag.toLowerCase()
    if (seen.has(key)) rejected.push({ tag, reason: 'duplicate' })
    else if (tags.length >= limit) rejected.push({ tag, reason: 'limit' })
    else if (validate && !validate(tag)) rejected.push({ tag, reason: 'invalid' })
    else {
      tags.push(tag)
      seen.add(key)
    }
  }
  return { tags, rejected }
}
