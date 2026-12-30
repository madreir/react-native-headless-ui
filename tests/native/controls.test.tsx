import { Pressable, ScrollView, Text, TextInput, View } from 'react-native'
import { fireEvent, render, screen } from '@testing-library/react-native'
import { Checkbox } from '@madreir/react-native-headless-ui/checkbox'
import { Switch } from '@madreir/react-native-headless-ui/switch'
import { ToggleGroup, ToggleGroupItem } from '@madreir/react-native-headless-ui/toggle-group'
import { Radio, RadioGroup } from '@madreir/react-native-headless-ui/radio-group'
import { Tab, TabIndicator, TabList, TabPanel, Tabs, useTabIndicatorLayout } from '@madreir/react-native-headless-ui/tabs'
import { Segment, SegmentList, SegmentedControl } from '@madreir/react-native-headless-ui/segmented-control'
import { Field } from '@madreir/react-native-headless-ui/field'
import { Select } from '@madreir/react-native-headless-ui/select'
import { Combobox } from '@madreir/react-native-headless-ui/combobox'

test('mixed checkboxes become checked then unchecked', async () => {
  const change = jest.fn()
  await render(<Checkbox defaultChecked="mixed" onCheckedChange={change}>{({ checked }) => <Text>{String(checked)}</Text>}</Checkbox>)
  expect(screen.getByRole('checkbox')).toBePartiallyChecked()
  await fireEvent.press(screen.getByText('mixed'))
  expect(screen.getByRole('checkbox')).toBeChecked()
  await fireEvent.press(screen.getByRole('checkbox'))
  expect(change.mock.calls).toEqual([[true], [false]])
})

test('controlled switch waits for the owner and ignores disabled presses', async () => {
  const change = jest.fn()
  await render(<Switch checked={false} onCheckedChange={change} />)
  await fireEvent.press(screen.getByRole('switch'))
  expect(screen.getByRole('switch')).not.toBeChecked()
  await screen.rerender(<Switch checked disabled onCheckedChange={change} />)
  await fireEvent.press(screen.getByRole('switch'))
  expect(change.mock.calls).toEqual([[true]])
})

test('choice controls preserve a disabled state supplied through native accessibility props', async () => {
  const onChange = jest.fn()
  await render(<View>
    <Checkbox accessibilityState={{ disabled: true }} onCheckedChange={onChange} />
    <Switch accessibilityState={{ disabled: true }} onCheckedChange={onChange} />
    <RadioGroup onValueChange={onChange}><Radio value="one" aria-disabled /></RadioGroup>
    <ToggleGroup onValueChange={onChange}>
      <ToggleGroupItem value="two" accessibilityState={{ disabled: true }} />
    </ToggleGroup>
  </View>)
  for (const role of ['checkbox', 'switch', 'radio', 'togglebutton'] as const) {
    const control = screen.getByRole(role)
    expect(control).toBeDisabled()
    await fireEvent.press(control)
  }
  expect(onChange).not.toHaveBeenCalled()
})

test('radio group skips disabled values and does not reselect the same value', async () => {
  const onChange = jest.fn()
  await render(
    <RadioGroup defaultValue="s" onValueChange={onChange}>
      <Radio value="s"><Text>Small</Text></Radio>
      <Radio value="m" disabled><Text>Medium</Text></Radio>
      <Radio value="l"><Text>Large</Text></Radio>
    </RadioGroup>,
  )
  for (const name of ['Small', 'Medium', 'Large']) await fireEvent.press(screen.getByText(name))
  expect(onChange.mock.calls).toEqual([['l']])
  expect(screen.getByRole('radio', { name: 'Large' })).toBeChecked()
})

test('multiple toggles preserve order and support deselecting one', async () => {
  const onChange = jest.fn()
  await render(
    <ToggleGroup multiple onValueChange={onChange}>
      {['A', 'B'].map((value) => <ToggleGroupItem key={value} value={value}><Text>{value}</Text></ToggleGroupItem>)}
    </ToggleGroup>,
  )
  for (const item of ['B', 'A', 'B']) await fireEvent.press(screen.getByText(item))
  expect(onChange.mock.calls).toEqual([[['B']], [['B', 'A']], [['A']]])
})

test('inactive kept panels are mounted but hidden from accessibility', async () => {
  await render(
    <Tabs defaultValue="a">
      <TabList><Tab value="a"><Text>First</Text></Tab><Tab value="b"><Text>Second</Text></Tab></TabList>
      <TabPanel value="a" keepMounted><Text>First page</Text></TabPanel>
      <TabPanel value="b"><Text>Second page</Text></TabPanel>
    </Tabs>,
  )
  expect(screen.queryByText('Second page', { includeHiddenElements: true })).toBeNull()
  await fireEvent.press(screen.getByText('Second'))
  expect(screen.getByText('Second page')).toBeVisible()
  expect(screen.queryByText('First page')).toBeNull()
  expect(screen.getByText('First page', { includeHiddenElements: true })).not.toBeVisible()
})

test('field combines instructions and validation with a custom input', async () => {
  const renderInput = jest.fn(() => null)
  await render(<Field label="Email" description="Work only" error="Required" renderInput={renderInput} />)
  expect(renderInput).toHaveBeenCalledWith(expect.objectContaining({ accessibilityHint: 'Work only. Required' }))
  expect(screen.getByRole('alert')).toHaveTextContent('Required')
})

test('tab indicators follow a renamed tab even when the native frame did not change', async () => {
  const measured = jest.fn()
  function Indicator() {
    const layout = useTabIndicatorLayout()
    return <Text>{layout ? layout.x + '/' + layout.width : 'hidden'}</Text>
  }
  const group = (name: string, show = true) => (
    <Tabs value={name}>
      <TabList>
        <TabIndicator />
        <Indicator />
        {show && <Tab value={name} onLayout={measured}><Text>Trips</Text></Tab>}
      </TabList>
    </Tabs>
  )
  await render(group('constructor'))
  expect(screen.getByText('hidden')).toBeVisible()
  await fireEvent(screen.getByRole('tab'), 'layout', { nativeEvent: { layout: { x: 24, y: 0, width: 112, height: 48 } } })
  expect(screen.getByText('24/112')).toBeVisible()
  await screen.rerender(group('new key'))
  expect(screen.getByText('24/112')).toBeVisible()
  expect(measured).toHaveBeenCalledTimes(1)
  await screen.rerender(group('new key', false))
  expect(screen.getByText('hidden')).toBeVisible()
})

test('segments use radio semantics, respect the controlled owner and forward presses', async () => {
  const onValueChange = jest.fn()
  const onPress = jest.fn()
  const group = (value: string) => (
    <SegmentedControl value={value} onValueChange={onValueChange}>
      <SegmentList>
        <Segment value="1"><Text>Train</Text></Segment>
        <Segment value="2" onPress={onPress}><Text>Ferry</Text></Segment>
        <Segment value="3" disabled><Text>Flight</Text></Segment>
      </SegmentList>
    </SegmentedControl>
  )
  await render(group('1'))
  for (const name of ['Train', 'Flight', 'Ferry']) await fireEvent.press(screen.getByRole('radio', { name }))
  expect(screen.getByRole('radio', { name: 'Train' })).toBeChecked()
  expect(onValueChange.mock.calls).toEqual([['2']])
  expect(onPress).toHaveBeenCalledTimes(1)
  await screen.rerender(group('2'))
  expect(screen.getByRole('radio', { name: 'Ferry' })).toBeChecked()
})

test('a custom field can use its own label and error hosts while observing focus and edits', async () => {
  const set = jest.fn()
  const animation = { state: { set }, hosts: { View, Text, TextInput, ScrollView, Pressable } }
  const onChangeText = jest.fn()
  const onFocus = jest.fn()
  const onBlur = jest.fn()
  await render(<Field label="Name" error="Too short" animation={animation}
    inputProps={{ defaultValue: 'A', onChangeText, onFocus, onBlur }}
    renderLabel={(props) => <Text testID="label" {...props} />}
    renderError={(props) => <Text testID="error" {...props} />} />)
  expect(screen.getByTestId('label')).toHaveTextContent('Name')
  expect(screen.getByRole('alert')).toHaveTextContent('Too short')
  const input = screen.getByLabelText('Name')
  await fireEvent(input, 'focus')
  await fireEvent.changeText(input, 'Al')
  expect(set).toHaveBeenLastCalledWith({ value: 'Al', focused: true, invalid: true, disabled: false })
  await fireEvent(input, 'blur')
  expect(set).toHaveBeenLastCalledWith(expect.objectContaining({ focused: false }))
  expect(onChangeText).toHaveBeenCalledWith('Al')
  expect(onFocus).toHaveBeenCalledTimes(1)
  expect(onBlur).toHaveBeenCalledTimes(1)
})

const cities = [{ label: 'London', value: 'ldn' }, { label: 'Lyon', value: 'lyn', disabled: true }, { label: 'Berlin', value: 'ber' }]

test('select leaves disabled choices alone and commits a valid one', async () => {
  const change = jest.fn()
  await render(<Select accessibilityLabel="City" options={cities} onValueChange={change} />)
  await fireEvent.press(screen.getByLabelText(/City,/))
  await fireEvent.press(screen.getByText('Lyon'))
  expect(change).not.toHaveBeenCalled()
  await fireEvent.press(screen.getByText('London'))
  expect(change.mock.calls).toEqual([['ldn']])
  expect(screen.getByLabelText('City, London')).toBeVisible()
})

test('combobox filters, reports an empty result and discards a draft on blur', async () => {
  await render(<Combobox accessibilityLabel="City" options={cities} defaultValue="ldn" />)
  const field = screen.getByLabelText('City')
  await fireEvent(field, 'focus')
  await fireEvent.changeText(field, 'ber')
  expect(screen.getByText('Berlin')).toBeVisible()
  expect(screen.queryByText('London')).toBeNull()
  await fireEvent.changeText(field, 'zzz')
  expect(screen.getByText('No results')).toBeVisible()
  await fireEvent(field, 'blur')
  expect(field).toHaveDisplayValue('London')
})

test('required toggle group enforces the lower and upper limits without trimming controlled values', async () => {
  const onChange = jest.fn()
  await render(
    <ToggleGroup multiple required maxSelected={2} defaultValue={['A']} onValueChange={onChange}>
      {['A', 'B', 'C'].map((value) => <ToggleGroupItem key={value} value={value}><Text>{value}</Text></ToggleGroupItem>)}
    </ToggleGroup>,
  )
  await fireEvent.press(screen.getByText('A'))
  await fireEvent.press(screen.getByText('B'))
  await fireEvent.press(screen.getByText('C'))
  await fireEvent.press(screen.getByText('A'))
  expect(onChange.mock.calls).toEqual([[['A', 'B']], [['B']]])
})

test('controlled select requests opening without forcing its owner', async () => {
  const onOpenChange = jest.fn()
  await render(<Select accessibilityLabel="City" options={cities} open={false} onOpenChange={onOpenChange} />)
  await fireEvent.press(screen.getByLabelText(/City,/))
  expect(onOpenChange).toHaveBeenCalledWith(true)
  expect(screen.queryByText('Berlin')).toBeNull()
})

test('busy combobox hides stale results, composes input handlers and reports only actual open changes', async () => {
  const onQueryChange = jest.fn()
  const onOpenChange = jest.fn()
  const onFocus = jest.fn()
  await render(<Combobox accessibilityLabel="City" options={cities} inputProps={{ onFocus }} busy
    onQueryChange={onQueryChange} onOpenChange={onOpenChange} />)
  const field = screen.getByLabelText('City')
  await fireEvent(field, 'focus')
  await fireEvent.changeText(field, 'ly')
  expect(onFocus).toHaveBeenCalledTimes(1)
  expect(onQueryChange).toHaveBeenCalledWith('ly')
  expect(screen.queryByText('Lyon')).toBeNull()
  expect(screen.queryByText('No results')).toBeNull()
  await fireEvent(field, 'blur')
  expect(onOpenChange.mock.calls).toEqual([[true], [false]])
})
