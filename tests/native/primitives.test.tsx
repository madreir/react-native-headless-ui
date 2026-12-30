import { Pressable, Text, TextInput, View } from 'react-native'
import { act, fireEvent, render, renderHook, screen } from '@testing-library/react-native'
import { useCheckbox } from '@madreir/react-native-headless-ui/checkbox'
import { useSwitch } from '@madreir/react-native-headless-ui/switch'
import { useRadioGroup } from '@madreir/react-native-headless-ui/radio-group'
import { useToggleGroup } from '@madreir/react-native-headless-ui/toggle-group'
import { useTabs } from '@madreir/react-native-headless-ui/tabs'
import { useAccordion } from '@madreir/react-native-headless-ui/accordion'
import { useDialog } from '@madreir/react-native-headless-ui/dialog'
import { useField } from '@madreir/react-native-headless-ui/field'
import { useRating } from '@madreir/react-native-headless-ui/rating'
import { usePagination } from '@madreir/react-native-headless-ui/pagination'

test('native checkboxes can start mixed, toggle locally and change to a controlled owner', async () => {
  const change = jest.fn()
  const { result, rerender } = await renderHook(({ checked, disabled }: { checked?: boolean; disabled?: boolean }) =>
    useCheckbox({ defaultChecked: 'mixed', checked, disabled, onCheckedChange: change }), { initialProps: {} })
  expect(result.current.buttonProps.accessibilityState.checked).toBe('mixed')
  await act(() => result.current.buttonProps.onPress())
  expect(result.current.checked).toBe(true)
  await rerender({ checked: false, disabled: true })
  await act(() => result.current.buttonProps.onPress())
  expect(result.current.checked).toBe(false)
  expect(change.mock.calls).toEqual([[true]])
  await rerender({ checked: true })
  await act(() => result.current.buttonProps.onPress())
  expect(change.mock.calls).toEqual([[true], [false]])
  expect(result.current.checked).toBe(true)
})

test('custom native switches expose the right role and honor disabled even on direct invocation', async () => {
  const { result, rerender } = await renderHook((disabled: boolean) => useSwitch({ disabled }), { initialProps: true })
  expect(result.current.buttonProps.accessibilityRole).toBe('switch')
  await act(() => result.current.buttonProps.onPress())
  expect(result.current.checked).toBe(false)
  await rerender(false)
  await act(() => result.current.buttonProps.onPress())
  expect(result.current.buttonProps.accessibilityState.checked).toBe(true)
})

test('radio groups can lock the entire group or a single option and report only new selections', async () => {
  const change = jest.fn()
  const { result, rerender } = await renderHook((disabled: boolean) => useRadioGroup({
    disabled, defaultValue: 'a', onValueChange: change,
  }), { initialProps: true })
  expect(result.current.groupProps.accessibilityRole).toBe('radiogroup')
  await act(() => result.current.itemProps('b').onPress())
  await rerender(false)
  await act(() => result.current.itemProps('b', true).onPress())
  expect(result.current.itemProps('a').accessibilityState.checked).toBe(true)
  await act(() => result.current.itemProps('b').onPress())
  await act(() => result.current.itemProps('b').onPress())
  expect(result.current.value).toBe('b')
  expect(change.mock.calls).toEqual([['b']])
})

test('custom toggle buttons derive both limits from distinct choices', async () => {
  const { result } = await renderHook(() => useToggleGroup({
    defaultValue: ['a', 'a'], multiple: true, required: true, maxSelected: 2,
  }))
  const press = (item: string) => act(() => result.current.itemProps(item).onPress())
  await press('a')
  expect(result.current.value).toEqual(['a'])
  await press('b')
  expect(result.current.itemProps('c').disabled).toBe(true)
  await press('c')
  await press('a')
  expect(result.current.value).toEqual(['b'])
  expect(result.current.itemProps('b').accessibilityState.checked).toBe(true)
})

test('separate tab bars can reuse values without sharing native IDs or exposing inactive panels', async () => {
  const { result } = await renderHook(() => [useTabs({ defaultValue: 'A' }), useTabs({ defaultValue: 'A' })])
  const primary = () => result.current[0]
  const secondary = result.current[1]
  expect(primary().tabProps('A').nativeID).not.toBe(secondary.tabProps('A').nativeID)
  expect(primary().panelProps('B')).toMatchObject({
    accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants', style: { display: 'none' },
  })
  await act(() => primary().tabProps('B', true).onPress())
  expect(primary().value).toBe('A')
  await act(() => primary().tabProps('B').onPress())
  expect(primary().panelProps('B').style).toBeUndefined()
  expect(primary().tabProps('B').accessibilityState.selected).toBe(true)
  expect(result.current[1].value).toBe('A')
})

test('disclosures honor a required open item and independent expansion in multiple mode', async () => {
  const { result, rerender } = await renderHook((multiple: boolean) => useAccordion({
    defaultValue: ['a'], collapsible: false, multiple,
  }), { initialProps: false })
  const press = (id: string, disabled = false) => act(() => result.current.triggerProps(id, disabled).onPress())
  await press('a')
  expect(result.current.triggerProps('a').accessibilityState.expanded).toBe(true)
  await press('b', true)
  expect(result.current.isOpen('b')).toBe(false)
  await press('b')
  expect(result.current.value).toEqual(['b'])
  await rerender(true)
  await press('c')
  expect(result.current.value).toEqual(['b', 'c'])
  await press('b')
  expect(result.current.isOpen('b')).toBe(false)
})

test('dialog distinguishes a user dismissal from an explicit close and supports controlled presentation', async () => {
  const change = jest.fn()
  const { result, rerender } = await renderHook(({ dismissible, open }: { dismissible: boolean; open?: boolean }) =>
    useDialog({ dismissible, open, onOpenChange: change }), { initialProps: { dismissible: false } })
  await act(() => result.current.triggerProps.onPress())
  expect(result.current.modalProps.visible).toBe(true)
  await act(() => {
    result.current.modalProps.onRequestClose()
    result.current.contentProps.onAccessibilityEscape()
  })
  expect(result.current.triggerProps.accessibilityState.expanded).toBe(true)
  await act(() => result.current.close())
  expect(result.current.open).toBe(false)
  await rerender({ dismissible: true, open: true })
  await act(() => result.current.contentProps.onAccessibilityEscape())
  expect(change.mock.calls).toEqual([[true], [false], [false]])
  expect(result.current.open).toBe(true)
})

test('field bindings expose native accessibility descriptions and focus without imposing a wrapper', async () => {
  const edit = jest.fn()
  function Input({ locked = false }: { locked?: boolean }) {
    const field = useField({
      label: 'Name', description: 'First name', error: 'Required',
      inputProps: { editable: !locked, readOnly: false, onChangeText: edit },
    })
    return (
      <>
        <Text {...field.labelProps} />
        <TextInput {...field.inputProps} />
        <Text {...field.descriptionProps} />
        <Text {...field.errorProps} />
        <Text>{field.focused ? 'Editing ' : 'Value '}{field.value}</Text>
      </>
    )
  }
  await render(<Input />)
  const input = screen.getByLabelText('Name')
  expect(input).toHaveProp('accessibilityHint', 'First name. Required')
  expect(screen.getByRole('alert')).toHaveTextContent('Required')
  await fireEvent(input, 'focus')
  await fireEvent.changeText(input, 'K')
  expect(screen.getByText('Editing K')).toBeVisible()
  await fireEvent(input, 'blur')
  expect(screen.getByText('Value K')).toBeVisible()
  await screen.rerender(<Input locked />)
  await fireEvent.changeText(input, 'Ken')
  expect(input).toHaveProp('editable', false)
  expect(edit.mock.calls).toEqual([['K']])
})

test('a custom rating offers one adjustable host and a bounded set of touch actions', async () => {
  const changes = jest.fn()
  function Stars({ readOnly = false }: { readOnly?: boolean }) {
    const rating = useRating({ accessibilityLabel: 'Trip', onValueChange: changes, allowClear: true, readOnly })
    return <View {...rating.rootProps}>
      <Pressable testID="three" {...rating.itemProps(3)} />
      <Pressable testID="invalid" {...rating.itemProps(6)} />
    </View>
  }
  await render(<Stars />)
  const score = screen.getByRole('adjustable')
  expect(screen.getByTestId('invalid', { includeHiddenElements: true })).toBeDisabled()
  await fireEvent.press(screen.getByTestId('three', { includeHiddenElements: true }))
  expect(score).toHaveAccessibilityValue({ now: 3, max: 5 })
  await fireEvent(score, 'accessibilityAction', { nativeEvent: { actionName: 'increment' } })
  await fireEvent(score, 'accessibilityAction', { nativeEvent: { actionName: 'decrement' } })
  await fireEvent.press(screen.getByTestId('three', { includeHiddenElements: true }))
  await screen.rerender(<Stars readOnly />)
  expect(screen.getByLabelText('Trip')).toHaveProp('accessibilityActions', [])
  expect(changes.mock.calls).toEqual([[3], [4], [3], [0]])
})

test('pagination guards invalid requests and adapts to an empty result set', async () => {
  const change = jest.fn()
  const { result, rerender } = await renderHook((count: number) => usePagination({
    count, onPageChange: change, pageLabel: (n) => 'Sheet ' + n,
  }), { initialProps: 12 })
  const pages = () => result.current
  expect(pages().previousProps.disabled).toBe(true)
  expect(pages().pageProps(4).accessibilityLabel).toBe('Sheet 4')
  for (const n of [-1, 0, 0.1, NaN, 1, 13]) await act(() => pages().pageProps(n).onPress())
  await act(() => pages().nextProps.onPress())
  await act(() => pages().pageProps(12).onPress())
  expect(pages().nextProps.disabled).toBe(true)
  await rerender(0)
  expect(pages().tokens).toEqual([])
  expect(pages().page).toBe(0)
  await act(() => pages().previousProps.onPress())
  await act(() => pages().nextProps.onPress())
  expect(change.mock.calls).toEqual([[2], [12]])
})
