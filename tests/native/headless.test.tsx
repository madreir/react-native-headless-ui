import { act, renderHook } from '@testing-library/react-native'
import { useDataTable } from '@madreir/react-native-headless-ui/data-table'
import { useTree } from '@madreir/react-native-headless-ui/tree'
import { useColorPicker } from '@madreir/react-native-headless-ui/color-picker'
import { useCombobox } from '@madreir/react-native-headless-ui/combobox'
import { useSelect } from '@madreir/react-native-headless-ui/select'
import { useMultiSelect } from '@madreir/react-native-headless-ui/multi-select'
import { useCalendar } from '@madreir/react-native-headless-ui/calendar'
import { useStepper } from '@madreir/react-native-headless-ui/stepper'

const cities = [
  { value: 'ber', label: 'Berlin', zone: 1 },
  { value: 'par', label: 'Paris', zone: 2, disabled: true },
  { value: 'sao', label: 'São Paulo', zone: 3, keywords: ['Brazil'] },
]

test('a custom select trigger, radio buttons and close action share state and preserve metadata', async () => {
  const onOpenChange = jest.fn()
  const { result } = await renderHook(() => useSelect({
    accessibilityLabel: 'City', options: cities, onOpenChange, defaultValue: 'ber',
  }))
  expect(result.current.selected?.zone).toBe(1)
  expect(result.current.triggerProps.accessibilityLabel).toBe('City, Berlin')
  await act(() => result.current.triggerProps.onPress())
  expect(result.current.triggerProps.accessibilityState.expanded).toBe(true)
  await act(() => result.current.optionProps(cities[1]).onPress())
  expect(result.current.open).toBe(true)
  expect(result.current.value).toBe('ber')
  await act(() => result.current.optionProps(cities[2]).onPress())
  expect(result.current.optionProps(cities[2])).toMatchObject({
    accessibilityRole: 'radio', accessibilityState: { checked: true },
  })
  expect(result.current.selected?.zone).toBe(3)
  expect(onOpenChange.mock.calls).toEqual([[true], [false]])
})

test('a select with no enabled options closes, refuses actions and can reopen when data returns', async () => {
  const { result, rerender } = await renderHook((options: typeof cities) => useSelect({
    accessibilityLabel: 'City', options, defaultOpen: true,
  }), { initialProps: cities })
  expect(result.current.open).toBe(true)
  await rerender([cities[1]])
  expect(result.current.open).toBe(false)
  await act(() => result.current.triggerProps.onPress())
  expect(result.current.triggerProps.disabled).toBe(true)
  await rerender(cities)
  expect(result.current.open).toBe(false)
  await act(() => result.current.show())
  expect(result.current.open).toBe(true)
})

test('a remote combobox hides stale data while loading, preserves the draft and commits once', async () => {
  const onValueChange = jest.fn()
  const filter = jest.fn((item: typeof cities[number], query: string) => String(item.zone) === query)
  const { result, rerender } = await renderHook((busy: boolean) => useCombobox({
    accessibilityLabel: 'City', options: cities, busy, onValueChange, filterOption: filter,
  }), { initialProps: true })
  await act(() => result.current.inputProps.onChangeText(' 3 '))
  expect(result.current.inputProps.value).toBe(' 3 ')
  expect(result.current.rows).toHaveLength(0)
  expect(result.current.empty).toBe(false)
  expect(filter).not.toHaveBeenCalled()
  await act(() => result.current.optionProps(cities[0]).onPress())
  expect(onValueChange).not.toHaveBeenCalled()
  await rerender(false)
  expect(result.current.rows).toEqual([cities[2]])
  await act(() => result.current.optionProps(result.current.rows[0]).onPress())
  expect(result.current.selected?.zone).toBe(3)
  expect(result.current.inputProps.value).toBe('São Paulo')
  expect(result.current.open).toBe(false)
  expect(result.current.query).toBe('')
  expect(onValueChange.mock.calls).toEqual([['sao']])
})

test('the owner can reject query, visibility and value changes independently', async () => {
  const onQueryChange = jest.fn()
  const onOpenChange = jest.fn()
  const onValueChange = jest.fn()
  const { result } = await renderHook(() => useCombobox({
    accessibilityLabel: 'City', options: cities, open: true, query: 'be', value: 'sao',
    onQueryChange, onOpenChange, onValueChange,
  }))
  await act(() => result.current.inputProps.onChangeText('pa'))
  expect(onQueryChange).toHaveBeenCalledWith('pa')
  expect(result.current.inputProps.value).toBe('be')
  await act(() => result.current.optionProps(cities[0]).onPress())
  expect(onOpenChange.mock.calls).toEqual([[false]])
  expect(onValueChange.mock.calls).toEqual([['ber']])
  expect(result.current.value).toBe('sao')
  expect(result.current.open).toBe(true)
})

test('multi-select keeps limits and disabled values across filters when rows recycle', async () => {
  const { result } = await renderHook(() => useMultiSelect({
    accessibilityLabel: 'Stops', options: cities, defaultValue: ['par'], minSelected: 1, maxSelected: 2,
  }))
  await act(() => result.current.inputProps.onChangeText('brazil'))
  expect(result.current.rows).toEqual([cities[2]])
  await act(() => result.current.optionProps(cities[2]).onPress())
  expect(result.current.value).toEqual(['par', 'sao'])
  await act(() => result.current.inputProps.onChangeText('ber'))
  expect(result.current.optionProps(cities[0]).disabled).toBe(true)
  await act(() => result.current.optionProps(cities[0]).onPress())
  expect(result.current.selected.map((c) => c.zone)).toEqual([2, 3])
  await act(() => result.current.clear())
  expect(result.current.value).toEqual(['par'])
  expect(result.current.optionProps(cities[1]).accessibilityState.checked).toBe(true)
})

test('a custom calendar has localized weekdays and selectable outside days with month boundaries', async () => {
  const { result } = await renderHook(() => useCalendar({
    defaultMonth: '2024-02', today: '2024-02-29', locale: 'en-US', showOutsideDays: true,
    min: '2024-02-15', max: '2024-03-01', fixedWeeks: true,
  }))
  expect(result.current.weekdays[0]).toBe('Mon')
  expect(result.current.weeks).toHaveLength(6)
  expect(result.current.header.canPrevious).toBe(false)
  const cell = (date: string) => result.current.weeks.flat().find((day) => day?.date === date)!
  expect(cell('2024-02-29').today).toBe(true)
  expect(result.current.dayProps(cell('2024-02-29')).accessibilityLabel).toBe('February 29, 2024')
  await act(() => result.current.dayProps(cell('2024-02-14')).onPress())
  expect(result.current.value).toBeNull()
  expect(cell('2024-03-01').outside).toBe(true)
  await act(() => result.current.dayProps(cell('2024-03-01')).onPress())
  expect(result.current.header.month).toBe('2024-03')
  expect(result.current.header.canNext).toBe(false)
  expect(result.current.dayProps(cell('2024-03-01')).accessibilityState.selected).toBe(true)
})

test('empty calendar cells do not create duplicate focus targets', async () => {
  const { result } = await renderHook(() => useCalendar({ month: '2024-02', disabled: true }))
  const days = result.current.weeks.flat()
  expect(days.filter(Boolean)).toHaveLength(29)
  expect(days[0]).toBeNull()
  expect(days.every((day) => !day || result.current.dayProps(day).disabled)).toBe(true)
})

test('custom step navigation skips disabled destinations and represents an empty journey explicitly', async () => {
  const { result, rerender } = await renderHook((steps: typeof cities) => useStepper({ steps }), { initialProps: cities })
  expect(result.current?.step.zone).toBe(1)
  await act(() => result.current?.stepProps(cities[1]).onPress())
  expect(result.current?.index).toBe(0)
  await act(() => result.current?.next())
  expect(result.current?.last).toBe(true)
  expect(result.current?.stepProps(cities[2]).accessibilityState.selected).toBe(true)
  await act(() => result.current?.previous())
  expect(result.current?.step.zone).toBe(1)
  await rerender([cities[1]])
  expect(result.current).toBeNull()
})

test('a virtual table can sort 10,000 rows and keep identity without rendering any row', async () => {
  const rows = Array.from({ length: 10_000 }, (_, i) => ({ id: 'row-' + i, price: 10_000 - i }))
  const column = { id: 'price', label: 'Price', compare: (a: typeof rows[number], b: typeof rows[number]) => a.price - b.price }
  const columns = [column]
  const onRowPress = jest.fn()
  const { result } = await renderHook(() => useDataTable({
    rows, columns, keyExtractor: (row) => row.id, selectable: 'multiple', onRowPress,
    isRowDisabled: (row) => row.price === 2, rowLabel: (row) => row.id,
  }))
  await act(() => result.current.headerProps(column).onPress())
  const ordered = result.current.rows
  expect(ordered[0]).toBe(rows[9999])
  expect(ordered[9999]).toBe(rows[0])
  await act(() => result.current.rowProps(ordered[0]).onPress())
  await act(() => result.current.rowProps(ordered[1]).onPress())
  expect(onRowPress).toHaveBeenCalledTimes(1)
  expect(result.current.rows).toBe(ordered)
  expect(result.current.selection).toEqual(['row-9999'])
  await act(() => result.current.headerProps(column).onPress())
  expect(result.current.rowProps(result.current.rows[9999])).toMatchObject({
    accessibilityLabel: 'row-9999', accessibilityState: { selected: true },
  })
  expect(result.current.sort).toEqual({ column: 'price', direction: 'desc' })
  await act(() => result.current.headerProps(column).onPress())
  expect(result.current.rows).toBe(rows)
})

test('table getters respect a controlled owner and non-sortable columns', async () => {
  const column = { id: 'name', label: 'Name' }
  const onSelectionChange = jest.fn()
  const { result } = await renderHook(() => useDataTable({
    rows: ['A', 'B'], columns: [column], keyExtractor: String, selectable: 'single',
    selection: ['B'], onSelectionChange,
  }))
  expect(result.current.headerProps(column).disabled).toBe(true)
  await act(() => result.current.headerProps(column).onPress())
  await act(() => result.current.rowProps('A').onPress())
  expect(onSelectionChange).toHaveBeenCalledWith(['A'])
  expect(result.current.isSelected('B')).toBe(true)
  expect(result.current.sort).toBeNull()
})

test('a custom tree host gets only visible rows, with disclosure and selection props', async () => {
  const details = { visits: 3 }
  const items = [{ id: 'a', label: 'City', children: [
    { id: 'b', label: 'Kyoto', data: details }, { id: 'c', label: 'Osaka', disabled: true },
  ] }]
  const { result } = await renderHook(() => useTree({
    items, itemLabel: ({ label, data }) => data ? label + ', visits ' + data.visits.toFixed() : label,
  }))
  const props = (index: number) => result.current.rowProps(result.current.rows[index])
  expect(result.current.rows).toHaveLength(1)
  await act(() => props(0).onPress())
  expect(props(0).accessibilityState.expanded).toBe(true)
  expect(result.current.rows.map((row) => row.depth)).toEqual([0, 1, 1])
  expect(result.current.rows[1].item.data).toBe(details)
  expect(props(1).accessibilityLabel).toBe('Kyoto, visits 3')
  await act(() => props(1).onPress())
  await act(() => props(2).onPress())
  expect(props(1).accessibilityState.selected).toBe(true)
  expect(result.current.value).toBe('b')
  await act(() => props(0).onPress())
  expect(result.current.rows).toHaveLength(1)
  expect(result.current.expanded).toEqual([])
})

test('a palette can use custom host controls without rendering an extra view', async () => {
  const { result } = await renderHook(() => useColorPicker({ defaultValue: '#fff' }))
  await act(() => result.current.swatch('#00ff00', 'Green').onPress())
  expect(result.current.value).toBe('#00FF00')
  await act(() => result.current.channel('alpha').onValueChange(50))
  expect(result.current.value).toBe('#00FF0080')
})
