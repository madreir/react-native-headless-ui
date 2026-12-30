import { useMemo } from 'react'
import type { ReactNode } from 'react'
import { Text, View } from 'react-native'
import type { ViewProps } from 'react-native'
import { useControllableState } from './internal/state.js'
import { visibleTree } from './internal/tree.js'
import type { TreeItem, TreeRow } from './internal/tree.js'
import { StatefulPressable } from './pressable.js'
import type { PressableProps, PressState } from './pressable.js'
import { createPart } from './internal/parts.js'

const RootPart = createPart('Tree.root', 'View', View)
const LabelPart = createPart('Tree.label', 'Text', Text)

export { visibleTree }
export type { TreeItem, TreeRow }
export type TreeItemState = PressState & Omit<TreeRow, 'item'> & { selected: boolean }

export interface TreeOptions<Data = unknown> {
  items: readonly TreeItem<Data>[]
  expanded?: readonly string[]
  defaultExpanded?: readonly string[]
  onExpandedChange?: (expanded: readonly string[]) => void
  value?: string | null
  defaultValue?: string | null
  onValueChange?: (value: string | null) => void
  disabled?: boolean
  itemLabel?: (item: TreeItem<Data>, depth: number) => string
}

export interface TreeProps<Data = unknown> extends Omit<ViewProps, 'children'>, TreeOptions<Data> {
  indent?: number
  itemStyle?: PressableProps<TreeItemState>['style']
  renderItem?: (item: TreeItem<Data>, state: TreeItemState) => ReactNode
}

const empty: readonly string[] = []
export function useTree<Data>({
  items, expanded, defaultExpanded = empty, onExpandedChange, value, defaultValue = null,
  onValueChange, disabled, itemLabel,
}: TreeOptions<Data>) {
  const [opened, setOpened] = useControllableState(expanded, defaultExpanded, onExpandedChange)
  const [selected, setSelected] = useControllableState(value, defaultValue, onValueChange)
  const rows = useMemo(() => visibleTree(items, new Set(opened)), [items, opened])
  const rowProps = ({ item, depth, branch, expanded: open }: TreeRow<Data>) => {
    const locked = Boolean(disabled || item.disabled)
    return {
      accessibilityRole: 'button',
      accessibilityLabel: itemLabel?.(item, depth) ?? item.label,
      accessibilityState: branch ? { expanded: open } : { selected: item.id === selected },
      disabled: locked,
      onPress: () => {
        if (locked) return
        if (branch) setOpened(open ? opened.filter((id) => id !== item.id) : [...opened, item.id])
        else setSelected(item.id)
      },
    } as const
  }
  return { rows, expanded: opened, value: selected, rowProps }
}

export function Tree<Data>({
  items, expanded, defaultExpanded, onExpandedChange, value, defaultValue,
  onValueChange, disabled, indent = 16, itemStyle, itemLabel, renderItem, ...props
}: TreeProps<Data>) {
  const tree = useTree({
    items, expanded, defaultExpanded, onExpandedChange, value, defaultValue, onValueChange, disabled, itemLabel,
  })
  return (
    <RootPart {...props}>
      {tree.rows.map((row) => (
        <StatefulPressable part="Tree.item"
          key={row.item.id} {...tree.rowProps(row)}
          getState={(state) => ({ ...state, depth: row.depth, branch: row.branch, expanded: row.expanded,
            selected: !row.branch && row.item.id === tree.value })}
          style={(state) => [{ marginStart: indent * row.depth }, typeof itemStyle === 'function' ? itemStyle(state) : itemStyle]}
        >
          {(state) => renderItem ? renderItem(row.item, state) : <LabelPart>{row.item.label}</LabelPart>}
        </StatefulPressable>
      ))}
    </RootPart>
  )
}
