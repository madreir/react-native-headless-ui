export interface TreeItem<Data = unknown> {
  id: string
  label: string
  disabled?: boolean
  data?: Data
  children?: readonly TreeItem<Data>[]
}

export interface TreeRow<Data = unknown> {
  item: TreeItem<Data>
  depth: number
  branch: boolean
  expanded: boolean
}

/** Iterative traversal avoids consuming the JS call stack for deeply nested data. */
export function visibleTree<Data>(items: readonly TreeItem<Data>[], expanded: ReadonlySet<string>) {
  const stack = items.map((item) => ({ item, depth: 0 })).reverse()
  const seen = new Set<string>()
  const rows: TreeRow<Data>[] = []
  while (stack.length) {
    const { item, depth } = stack.pop()!
    if (seen.has(item.id)) continue
    seen.add(item.id)
    const children = item.children ?? []
    const branch = children.length > 0
    const open = branch && expanded.has(item.id)
    rows.push({ item, depth, branch, expanded: open })
    if (open) {
      for (let i = children.length - 1; i >= 0; i--) stack.push({ item: children[i], depth: depth + 1 })
    }
  }
  return rows
}
