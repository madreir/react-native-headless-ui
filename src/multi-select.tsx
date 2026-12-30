import { useMemo } from 'react'
import type { ReactNode } from 'react'
import { ScrollView, Text, View } from 'react-native'
import type { StyleProp, ViewProps, ViewStyle } from 'react-native'
import { StatefulPressable } from './pressable.js'
import type { PressState, PressableProps } from './pressable.js'
import { useControllableState } from './internal/state.js'
import { rankItems } from './internal/search.js'
import { SearchField } from './search-field.js'
import type { SearchFieldProps } from './search-field.js'
import { createPart } from './internal/parts.js'

const RootPart = createPart('MultiSelect.root', 'View', View)
const ListPart = createPart('MultiSelect.list', 'ScrollView', ScrollView)
const LabelPart = createPart('MultiSelect.label', 'Text', Text)

export interface MultiSelectOption {
  value: string
  label: string
  keywords?: readonly string[]
  disabled?: boolean
}
export type MultiSelectOptionState = PressState & { selected: boolean }
export interface MultiSelectOptions<Option extends MultiSelectOption = MultiSelectOption> {
  accessibilityLabel: string
  options: readonly Option[]
  value?: readonly string[]
  defaultValue?: readonly string[]
  onValueChange?: (value: readonly string[]) => void
  query?: string
  defaultQuery?: string
  onQueryChange?: (query: string) => void
  disabled?: boolean
  maxSelected?: number
  minSelected?: number
}
export interface MultiSelectProps<Option extends MultiSelectOption = MultiSelectOption>
  extends Omit<ViewProps, 'children' | 'accessibilityLabel'>, Omit<MultiSelectOptions<Option>, 'query' | 'defaultQuery' | 'onQueryChange'> {
  searchable?: boolean
  searchProps?: SearchFieldProps
  listStyle?: StyleProp<ViewStyle>
  optionStyle?: PressableProps<MultiSelectOptionState>['style']
  renderOption?: (option: Option, state: MultiSelectOptionState) => ReactNode
  renderSummary?: (state: { selected: readonly Option[]; clear: () => void }) => ReactNode
  renderEmpty?: (query: string) => ReactNode
}

export function useMultiSelect<Option extends MultiSelectOption>({
  accessibilityLabel, options, value, defaultValue = [], onValueChange, disabled = false,
  maxSelected = Infinity, minSelected = 0, query: controlled, defaultQuery = '', onQueryChange,
}: MultiSelectOptions<Option>) {
  const [selected, setSelected] = useControllableState(value, defaultValue, onValueChange)
  const [query, setQuery] = useControllableState(controlled, defaultQuery, onQueryChange)
  const rows = useMemo(() => query ? rankItems(options, query) : options, [options, query])
  const values = useMemo(() => new Set(selected), [selected])
  const chosen = useMemo(() => options.filter((option) => values.has(option.value)), [options, values])
  const min = Math.max(0, Math.trunc(minSelected) || 0)
  const max = Math.max(min, Math.trunc(maxSelected) || 0)
  const clear = () => {
    if (disabled) return
    const remaining = new Set(values)
    for (const option of chosen) {
      if (!option.disabled && remaining.size > min) remaining.delete(option.value)
    }
    if (remaining.size !== values.size) setSelected([...remaining])
  }
  const inputProps = {
    accessibilityLabel, editable: !disabled, value: query,
    onChangeText: (text: string) => { if (!disabled) setQuery(text) },
  }
  const optionProps = (option: Option) => {
    const checked = values.has(option.value)
    const locked = Boolean(disabled || option.disabled || (checked ? values.size <= min : values.size >= max))
    return {
      accessibilityRole: 'checkbox',
      accessibilityLabel: option.label,
      accessibilityState: { checked },
      disabled: locked,
      onPress: () => {
        if (locked) return
        setSelected(checked ? [...values].filter((item) => item !== option.value) : [...values, option.value])
      },
    } as const
  }
  return { rows, query, value: selected, selected: chosen, inputProps, optionProps, clear }
}

export function MultiSelect<Option extends MultiSelectOption>({
  accessibilityLabel, options, value, defaultValue, onValueChange, disabled,
  maxSelected, minSelected, searchable, searchProps,
  listStyle, optionStyle, renderOption, renderSummary, renderEmpty, ...props
}: MultiSelectProps<Option>) {
  const selection = useMultiSelect({
    accessibilityLabel, options, value, defaultValue, onValueChange, disabled, maxSelected, minSelected,
    query: searchable ? searchProps?.value : '', defaultQuery: searchProps?.defaultValue,
    onQueryChange: searchProps?.onValueChange,
  })
  return (
    <RootPart {...props}>
      {renderSummary?.({ selected: selection.selected, clear: selection.clear })}
      {searchable && (
        <SearchField
          accessibilityLabel={accessibilityLabel} {...searchProps}
          value={selection.query} onValueChange={selection.inputProps.onChangeText} disabled={disabled || searchProps?.disabled}
        />
      )}
      <ListPart
        accessibilityLabel={accessibilityLabel} keyboardShouldPersistTaps="handled"
        nestedScrollEnabled style={[{ flexGrow: 0 }, listStyle]}
      >
        {!selection.rows.length && renderEmpty?.(selection.query)}
        {selection.rows.map((option) => {
          const item = selection.optionProps(option)
          return (
            <StatefulPressable part="MultiSelect.option"
              key={option.value} {...item} style={optionStyle}
              getState={(state) => ({ ...state, selected: item.accessibilityState.checked })}
            >
              {(state) => renderOption ? renderOption(option, state) : <LabelPart>{option.label}</LabelPart>}
            </StatefulPressable>
          )
        })}
      </ListPart>
    </RootPart>
  )
}
