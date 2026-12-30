import type { ComponentProps, ReactNode } from 'react'
import { ScrollView, Text, View } from 'react-native'
import type { StyleProp, ViewProps, ViewStyle } from 'react-native'
import { SearchField } from './search-field.js'
import type { PressableProps, PressState } from './pressable.js'
import { StatefulPressable } from './pressable.js'
import { useControllableState } from './internal/state.js'
import { rankItems } from './internal/search.js'
import { createPart } from './internal/parts.js'

const RootPart = createPart('Command.root', 'View', View)
const ListPart = createPart('Command.list', 'ScrollView', ScrollView)
const GroupPart = createPart('Command.group', 'View', View)
const HeadingPart = createPart('Command.heading', 'Text', Text)
const LabelPart = createPart('Command.label', 'Text', Text)

export interface CommandItem {
  id: string
  label: string
  group?: string
  keywords?: readonly string[]
  disabled?: boolean
  onSelect?: () => void
}

export type CommandItemState = PressState & { query: string }
export interface CommandProps<Item extends CommandItem = CommandItem> extends Omit<ViewProps, 'children'> {
  accessibilityLabel: string
  items: readonly Item[]
  query?: string
  defaultQuery?: string
  onQueryChange?: (query: string) => void
  onSelect?: (item: Item) => void
  filter?: false | ((items: readonly Item[], query: string) => readonly Item[])
  disabled?: boolean
  searchProps?: Omit<ComponentProps<typeof SearchField>, 'value' | 'defaultValue' | 'onValueChange'>
  listStyle?: StyleProp<ViewStyle>
  itemStyle?: PressableProps<CommandItemState>['style']
  renderGroup?: (group: string) => ReactNode
  renderItem?: (item: Item, state: CommandItemState) => ReactNode
  renderEmpty?: (query: string) => ReactNode
}

export function Command<Item extends CommandItem>({
  accessibilityLabel, items, query, defaultQuery = '', onQueryChange, onSelect, filter = rankItems,
  disabled, searchProps, listStyle, itemStyle, renderGroup, renderItem, renderEmpty, ...props
}: CommandProps<Item>) {
  const [text, setText] = useControllableState(query, defaultQuery, onQueryChange)
  const matches = filter ? filter(items, text) : items
  const groups = new Map<string, Item[]>()
  for (const item of matches) {
    const group = item.group ?? ''
    if (!groups.has(group)) groups.set(group, [])
    groups.get(group)!.push(item)
  }
  const choose = (item: Item | undefined) => {
    if (!item || item.disabled || disabled) return
    item.onSelect?.()
    onSelect?.(item)
  }
  return (
    <RootPart {...props}>
      <SearchField
        accessibilityLabel={accessibilityLabel} {...searchProps}
        value={text} onValueChange={setText} disabled={disabled || searchProps?.disabled}
        onSubmitEditing={(event) => {
          searchProps?.onSubmitEditing?.(event)
          choose([...groups.values()].flat().find((item) => !item.disabled))
        }}
      />
      <ListPart keyboardShouldPersistTaps="handled" nestedScrollEnabled style={[{ flexGrow: 0 }, listStyle]}>
        {matches.length === 0 && renderEmpty?.(text)}
        {[...groups].map(([group, entries]) => (
          <GroupPart key={group}>
            {group !== '' && (renderGroup ? renderGroup(group) : <HeadingPart accessibilityRole="header">{group}</HeadingPart>)}
            {entries.map((item) => (
              <StatefulPressable part="Command.item"
                key={item.id} getState={(state) => ({ ...state, query: text })}
                accessibilityLabel={item.label} disabled={disabled || item.disabled}
                style={itemStyle} onPress={() => choose(item)}
              >
                {(state) => renderItem ? renderItem(item, state) : <LabelPart>{item.label}</LabelPart>}
              </StatefulPressable>
            ))}
          </GroupPart>
        ))}
      </ListPart>
    </RootPart>
  )
}
