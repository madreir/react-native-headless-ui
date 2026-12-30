export interface SortOrder {
  column: string
  direction: 'asc' | 'desc'
}

export function cycleSort(current: SortOrder | null, column: string): SortOrder | null {
  if (current?.column !== column) return { column, direction: 'asc' }
  return current.direction === 'asc' ? { column, direction: 'desc' } : null
}

export function sortRows<Row>(
  rows: readonly Row[], sort: SortOrder | null, columns: readonly { id: string; compare?: (a: Row, b: Row) => number }[],
): readonly Row[] {
  const compare = sort && columns.find((col) => col.id === sort.column)?.compare
  if (!compare || !sort) return rows
  const factor = sort.direction === 'asc' ? 1 : -1
  return [...rows].sort((a, b) => factor * compare(a, b))
}
