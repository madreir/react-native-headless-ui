import { useMemo } from 'react'
import type { ReactNode } from 'react'
import { Text, View } from 'react-native'
import type { StyleProp, ViewProps, ViewStyle } from 'react-native'
import { cycleSort, sortRows } from './internal/table.js'
import type { SortOrder } from './internal/table.js'
import { useControllableState } from './internal/state.js'
import { StatefulPressable } from './pressable.js'
import type { PressState, PressableProps } from './pressable.js'
import { createPart } from './internal/parts.js'

const RootPart = createPart('DataTable.root', 'View', View)
const HeaderPart = createPart('DataTable.header', 'View', View)
const ColumnLabelPart = createPart('DataTable.columnLabel', 'Text', Text)
const CellPart = createPart('DataTable.cell', 'View', View)
const RowPart = createPart('DataTable.row', 'View', View)

export type { SortOrder }
export { sortRows }
export interface TableColumn<Row> {
  id: string
  label: string
  compare?: (a: Row, b: Row) => number
}
export interface DataColumn<Row> extends TableColumn<Row> {
  renderCell: (row: Row, index: number) => ReactNode
  style?: StyleProp<ViewStyle>
}
export type HeaderState = PressState & { direction: SortOrder['direction'] | null }
export type RowState = PressState & { index: number; selected: boolean }
export interface DataTableOptions<Row> {
  rows: readonly Row[]
  columns: readonly TableColumn<Row>[]
  keyExtractor: (row: Row) => string
  sort?: SortOrder | null
  defaultSort?: SortOrder | null
  onSortChange?: (sort: SortOrder | null) => void
  manualSort?: boolean
  selectable?: 'single' | 'multiple'
  selection?: readonly string[]
  defaultSelection?: readonly string[]
  onSelectionChange?: (ids: readonly string[]) => void
  isRowDisabled?: (row: Row) => boolean
  onRowPress?: (row: Row) => void
  rowLabel?: (row: Row) => string
  sortLabel?: (direction: SortOrder['direction']) => string
}
export interface DataTableProps<Row> extends Omit<ViewProps, 'children'>, DataTableOptions<Row> {
  columns: readonly DataColumn<Row>[]
  headerStyle?: StyleProp<ViewStyle>
  headerCellStyle?: PressableProps<HeaderState>['style']
  rowStyle?: PressableProps<RowState>['style']
  cellStyle?: StyleProp<ViewStyle>
  renderHeader?: (column: DataColumn<Row>, state: HeaderState) => ReactNode
  renderEmpty?: () => ReactNode
}

const empty: readonly string[] = []

export function useDataTable<Row>({
  rows, columns, keyExtractor, sort, defaultSort = null, onSortChange, manualSort, selectable,
  selection, defaultSelection = empty, onSelectionChange, isRowDisabled, onRowPress, rowLabel,
  sortLabel = (direction) => direction === 'asc' ? 'Ascending' : 'Descending',
}: DataTableOptions<Row>) {
  const [order, setOrder] = useControllableState(sort, defaultSort, onSortChange)
  const [selected, setSelected] = useControllableState(selection, defaultSelection, onSelectionChange)
  const sorted = useMemo(() => manualSort ? rows : sortRows(rows, order, columns), [manualSort, rows, order, columns])
  const values = useMemo(() => new Set(selected), [selected])
  const isSelected = (row: Row) => values.has(keyExtractor(row))
  const headerProps = (column: TableColumn<Row>) => {
    const direction = order?.column === column.id ? order.direction : null
    const sortable = Boolean(column.compare || manualSort)
    return {
      accessibilityRole: sortable ? 'button' : 'header',
      accessibilityLabel: column.label,
      accessibilityValue: direction ? { text: sortLabel(direction) } : undefined,
      disabled: !sortable,
      onPress: () => { if (sortable) setOrder(cycleSort(order, column.id)) },
    } as const
  }
  const rowProps = (row: Row) => {
    const id = keyExtractor(row)
    const marked = values.has(id)
    const disabled = Boolean(isRowDisabled?.(row))
    return {
      accessibilityRole: 'button',
      accessibilityLabel: rowLabel?.(row),
      accessibilityState: selectable ? { selected: marked } : undefined,
      disabled,
      onPress: () => {
        if (disabled) return
        if (selectable) setSelected(marked ? selected.filter((item) => item !== id)
          : selectable === 'single' ? [id] : [...selected, id])
        onRowPress?.(row)
      },
    } as const
  }
  return { rows: sorted, sort: order, selection: selected, isSelected, headerProps, rowProps }
}

export function DataTable<Row>({
  rows, columns, keyExtractor, sort, defaultSort, onSortChange, manualSort, selectable,
  selection, defaultSelection, onSelectionChange, isRowDisabled, onRowPress, rowLabel, sortLabel,
  headerStyle, headerCellStyle, rowStyle, cellStyle, renderHeader, renderEmpty, ...props
}: DataTableProps<Row>) {
  const table = useDataTable({
    rows, columns, keyExtractor, sort, defaultSort, onSortChange, manualSort, selectable,
    selection, defaultSelection, onSelectionChange, isRowDisabled, onRowPress, rowLabel, sortLabel,
  })
  return (
    <RootPart {...props}>
      <HeaderPart style={[{ flexDirection: 'row' }, headerStyle]}>
        {columns.map((column) => {
          const direction = table.sort?.column === column.id ? table.sort.direction : null
          return (
            <StatefulPressable part="DataTable.column"
              key={column.id} {...table.headerProps(column)}
              getState={(state) => ({ ...state, direction })}
              style={(state) => [{ flex: 1 }, column.style, typeof headerCellStyle === 'function' ? headerCellStyle(state) : headerCellStyle]}
            >
              {(state) => renderHeader ? renderHeader(column, state) : <ColumnLabelPart>{column.label}</ColumnLabelPart>}
            </StatefulPressable>
          )
        })}
      </HeaderPart>
      {!table.rows.length && renderEmpty?.()}
      {table.rows.map((row, index) => {
        const id = keyExtractor(row)
        const marked = table.isSelected(row)
        const cells = columns.map((column) => (
          <CellPart key={column.id} style={[{ flex: 1 }, column.style, cellStyle]}>{column.renderCell(row, index)}</CellPart>
        ))
        const style = (state: PressState) => [
          { flexDirection: 'row' } as const, typeof rowStyle === 'function' ? rowStyle({ ...state, index, selected: marked }) : rowStyle,
        ]
        if (!selectable && !onRowPress) {
          return <RowPart key={id} style={style({ pressed: false, disabled: false, focused: false, hovered: false })}>{cells}</RowPart>
        }
        return (
          <StatefulPressable part="DataTable.selectableRow"
            key={id} {...table.rowProps(row)}
            getState={(state) => ({ ...state, index, selected: marked })} style={style}
          >{cells}</StatefulPressable>
        )
      })}
    </RootPart>
  )
}
