import { Fragment } from 'react'
import type { ReactNode } from 'react'
import { Text, View } from 'react-native'
import type { ViewProps } from 'react-native'
import { useControllableState } from './internal/state.js'
import { Pressable, StatefulPressable } from './pressable.js'
import type { PressState, PressableProps } from './pressable.js'
import { createPart } from './internal/parts.js'

const SeparatorPart = createPart('Breadcrumb.separator', 'Text', Text)
const RootPart = createPart('Breadcrumb.root', 'View', View)
const ToggleLabelPart = createPart('Breadcrumb.toggleLabel', 'Text', Text)
const LabelPart = createPart('Breadcrumb.label', 'Text', Text)

export interface BreadcrumbItem {
  id: string
  label: string
  disabled?: boolean
}
export type BreadcrumbState = PressState & { current: boolean; index: number }
export interface BreadcrumbProps<Item extends BreadcrumbItem = BreadcrumbItem> extends Omit<ViewProps, 'children'> {
  items: readonly Item[]
  onSelect: (item: Item, index: number) => void
  maxItems?: number
  expanded?: boolean
  defaultExpanded?: boolean
  onExpandedChange?: (expanded: boolean) => void
  expandLabel?: string
  collapseLabel?: string
  itemStyle?: PressableProps<BreadcrumbState>['style']
  renderItem?: (item: Item, state: BreadcrumbState) => ReactNode
  renderToggle?: (expanded: boolean) => ReactNode
  separator?: ReactNode
}

export function Breadcrumb<Item extends BreadcrumbItem>({
  items, onSelect, maxItems = Infinity, expanded, defaultExpanded = false, onExpandedChange,
  expandLabel = 'Show full path', collapseLabel = 'Shorten path',
  itemStyle, renderItem, renderToggle, separator = <SeparatorPart> / </SeparatorPart>, style, ...props
}: BreadcrumbProps<Item>) {
  const [full, setFull] = useControllableState(expanded, defaultExpanded, onExpandedChange)
  const limit = Math.max(3, Math.trunc(maxItems))
  const collapsible = items.length > limit
  const visible = collapsible && !full ? [items[0], ...items.slice(2 - limit)] : items
  return (
    <RootPart {...props} style={[{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' }, style]}>
      {visible.map((item, i) => {
        const index = i === 0 ? 0 : items.length - visible.length + i
        const current = index === items.length - 1
        return (
          <Fragment key={item.id}>
            {i > 0 && separator}
            {i === 1 && collapsible && (
              <>
                <Pressable part="Breadcrumb.toggle"
                  accessibilityLabel={full ? collapseLabel : expandLabel}
                  accessibilityState={{ expanded: full }} onPress={() => setFull(!full)}
                >{renderToggle ? renderToggle(full) : <ToggleLabelPart>{full ? '−' : '…'}</ToggleLabelPart>}</Pressable>
                {separator}
              </>
            )}
            <StatefulPressable part="Breadcrumb.item"
              accessibilityRole={current ? 'text' : 'link'}
              accessibilityLabel={item.label} accessibilityState={{ selected: current }}
              disabled={item.disabled || current}
              style={itemStyle} getState={(state) => ({ ...state, current, index })}
              onPress={() => onSelect(item, index)}
            >
              {(state) => renderItem ? renderItem(item, state) : <LabelPart>{item.label}</LabelPart>}
            </StatefulPressable>
          </Fragment>
        )
      })}
    </RootPart>
  )
}
