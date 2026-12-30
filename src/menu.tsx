import type { ReactNode } from 'react'
import { ScrollView, Text } from 'react-native'
import type { StyleProp, TextStyle } from 'react-native'
import { Popover } from './popover.js'
import type { PopoverProps } from './popover.js'
import { StatefulPressable } from './pressable.js'
import type { PressState, PressableProps } from './pressable.js'
import { createPart } from './internal/parts.js'

const ListPart = createPart('Menu.list', 'ScrollView', ScrollView)
const LabelPart = createPart('Menu.label', 'Text', Text)

export interface MenuItem {
  id: string
  label: string
  disabled?: boolean
  destructive?: boolean
  checked?: boolean
  closeOnSelect?: boolean
  onSelect?: () => void
}

export type MenuItemState = PressState & { checked?: boolean; destructive: boolean }
export interface MenuProps<Item extends MenuItem = MenuItem> extends Omit<PopoverProps, 'children'> {
  items: readonly Item[]
  onSelect?: (item: Item) => void
  itemStyle?: PressableProps<MenuItemState>['style']
  textStyle?: StyleProp<TextStyle>
  renderItem?: (item: Item, state: MenuItemState) => ReactNode
}

export function Menu<Item extends MenuItem>({
  items, onSelect, itemStyle, textStyle, renderItem, disabled, ...props
}: MenuProps<Item>) {
  return (
    <Popover {...props} disabled={disabled || items.length === 0}>
      {({ close }) => (
        <ListPart accessibilityRole="menu" keyboardShouldPersistTaps="handled" style={{ flexGrow: 0 }}>
          {items.map((item) => (
            <StatefulPressable part="Menu.item"
              key={item.id}
              accessibilityLabel={item.label}
              accessibilityRole={item.checked === undefined ? 'menuitem' : 'checkbox'}
              accessibilityState={{ checked: item.checked }}
              getState={(state) => ({ ...state, checked: item.checked, destructive: Boolean(item.destructive) })}
              style={itemStyle}
              disabled={item.disabled}
              onPress={() => {
                if (item.closeOnSelect !== false) close()
                item.onSelect?.()
                onSelect?.(item)
              }}
            >
              {(state) => renderItem ? renderItem(item, state) : <LabelPart style={textStyle}>{item.label}</LabelPart>}
            </StatefulPressable>
          ))}
        </ListPart>
      )}
    </Popover>
  )
}
