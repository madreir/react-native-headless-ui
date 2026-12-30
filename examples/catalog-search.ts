interface Searchable {
  id: string
  name: string
  group: string
  keywords: string
  summary: string
  symbols: readonly string[]
}

const ignored = new Set(['a', 'an', 'the', 'with', 'to', 'of', 'for', 'in', 'on', 'and', 'using', 'react', 'native',
  'как', 'для', 'и', 'в', 'по', 'с', 'на', 'из', 'или', 'показать', 'сделать', 'добавить'])
const fold = (text: string) => text.toLowerCase().replace(/ё/g, 'е')
const split = (text: string) => fold(text).split(/[^a-z0-9а-я]+/).filter(Boolean)
const compact = (text: string) => split(text).join('')

// Recognize common Russian noun endings in task queries. Only whole words
// get this fallback, after names, exact terms and prefix matches.
function stem(word: string) {
  if (word.length < 4 || !/^[а-я]+$/.test(word)) return word
  const root = word.replace(/(ами|ями|ая|ое|ый|ую|ые|ой|ей|ом|ов|ах|ам|ям|ых|у|ю|ы|и|а|я|е|о|ь|й)$/, '')
    .replace(/ок$/, 'к')
  return root.length >= 3 ? root : word
}

export function createCatalogSearch<T extends Searchable>(items: readonly T[]) {
  const index = items.map((item) => {
    const name = split(item.id)
    const aliases = item.symbols.map(compact)
    const keywords = split(item.keywords)
    const details = split(item.group + ' ' + item.summary)
    const all = [...name, ...keywords, ...details]
    return {
      item, name, aliases, keywords, all, roots: new Set(all.map(stem)),
      primary: [compact(item.id), compact(item.name)],
    }
  })
  return (input: string) => {
    const query = input.trim().replace(/^(?:@madreir\/)?react-native-headless-ui\//i, '')
    if (!query) return [...items]
    const joined = compact(query)
    const terms = [...new Set(split(query))]
    if (!terms.length) return []
    const words = terms.length === 1 ? terms : terms.filter((word) => !ignored.has(word))
    if (!words.length) return []
    const ranked: { item: T; score: number }[] = []
    for (const { item, primary, name, aliases, keywords, roots, all } of index) {
      if (primary.includes(joined) || aliases.includes(joined)) {
        ranked.push({ item, score: primary.includes(joined) ? 10000 : 9000 })
        continue
      }
      let score = 0
      let missing = 0
      for (const word of words) {
        const points = name.includes(word) ? 18 : primary.some((entry) => entry.startsWith(word)) ? 14
          : keywords.includes(word) ? 10 : all.includes(word) ? 8 : roots.has(stem(word)) ? 7
          : all.some((entry) => entry.startsWith(word)) ? 5 : aliases.some((entry) => entry.includes(word)) ? 2 : 0
        if (!points) missing++
        if (missing > 1) break
        score += points
      }
      if (!missing) ranked.push({ item, score: score + (name[0] === words[0] ? 3 : 0) })
      // Allow one unknown qualifier in a longer task, always below complete matches.
      else if (missing === 1 && words.length >= 3 && score >= 16) ranked.push({ item, score: score / (score + 1) })
    }
    return ranked.sort((a, b) => b.score - a.score).map(({ item }) => item)
  }
}
