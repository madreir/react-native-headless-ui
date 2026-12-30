import { fireEvent, render, screen } from '@testing-library/react-native'
import { Calendar } from '@madreir/react-native-headless-ui/calendar'
import { DatePicker } from '@madreir/react-native-headless-ui/date-picker'
import { DateRangePicker } from '@madreir/react-native-headless-ui/date-range-picker'
import { TimePicker } from '@madreir/react-native-headless-ui/time-picker'
import { WheelPicker } from '@madreir/react-native-headless-ui/wheel-picker'

const dates = {
  testID: 'month', defaultMonth: '2024-02', min: '2024-02-04', max: '2024-03-13', locale: 'en-US',
  isDateDisabled: (day: string) => day === '2024-02-14',
}

test('calendar constrains both day choices and navigation, including leap day', async () => {
  const choose = jest.fn()
  await render(<Calendar {...dates} onValueChange={choose} />)
  expect(screen.getByLabelText('Previous month')).toBeDisabled()
  for (const day of ['01', '14', '29']) await fireEvent.press(screen.getByTestId('month-2024-02-' + day))
  expect(choose.mock.calls).toEqual([['2024-02-29']])
  expect(screen.getByTestId('month-2024-02-29')).toBeSelected()
  await fireEvent.press(screen.getByLabelText('Next month'))
  expect(screen.getByText('March 2024')).toBeVisible()
  expect(screen.getByLabelText('Next month')).toBeDisabled()
  expect(screen.getByTestId('month-2024-03-14')).toBeDisabled()
})

test('controlled calendar requests month changes without moving its cursor', async () => {
  const monthChange = jest.fn()
  await render(<Calendar {...dates} month="2024-02" onMonthChange={monthChange} />)
  await fireEvent.press(screen.getByLabelText('Next month'))
  expect(monthChange.mock.calls).toEqual([['2024-03']])
  expect(screen.getByText('February 2024')).toBeVisible()
})

test('calendar ignores malformed bounds and normalizes the week start in labels and dates', async () => {
  const choose = jest.fn()
  await render(<Calendar {...dates} min="bad" max="2024-02-00" weekStartsOn={Infinity} onValueChange={choose} />)
  expect(screen.getByText('Mon')).toBeVisible()
  await fireEvent.press(screen.getByTestId('month-2024-02-01'))
  expect(choose).toHaveBeenCalledWith('2024-02-01')
})

test('an unfinished range restarts if the first date became unavailable', async () => {
  const change = jest.fn()
  const view = (closed: string) => <DateRangePicker {...dates} isDateDisabled={(day) => day === closed} onValueChange={change} />
  await render(view('2024-02-14'))
  await fireEvent.press(screen.getByText('16'))
  await screen.rerender(view('2024-02-16'))
  await fireEvent.press(screen.getByText('17'))
  expect(change).toHaveBeenLastCalledWith({ start: '2024-02-17', end: null })
  await fireEvent.press(screen.getByText('18'))
  expect(change).toHaveBeenLastCalledWith({ start: '2024-02-17', end: '2024-02-18' })
})

test('a date draft must be confirmed and cancellation discards it', async () => {
  const choose = jest.fn()
  await render(<DatePicker accessibilityLabel="Arrival" calendarProps={dates} onValueChange={choose} />)
  await fireEvent.press(screen.getByText('Choose date'))
  expect(screen.getByRole('button', { name: 'Apply' })).toBeDisabled()
  await fireEvent.press(screen.getByText('29'))
  await fireEvent.press(screen.getByText('Cancel'))
  expect(choose).not.toHaveBeenCalled()
  await fireEvent.press(screen.getByText('Choose date'))
  expect(screen.getByRole('button', { name: 'Apply' })).toBeDisabled()
  await fireEvent.press(screen.getByText('21'))
  await fireEvent.press(screen.getByRole('button', { name: 'Apply' }))
  expect(choose.mock.calls).toEqual([['2024-02-21']])
  expect(screen.getByText('2024-02-21')).toBeVisible()
})

test('range orders reverse picks and preserves the first pick when a disabled day lies inside', async () => {
  const change = jest.fn()
  const invalid = jest.fn()
  await render(<DateRangePicker {...dates} minDays={2} maxDays={10} onInvalidRange={invalid} onValueChange={change} />)
  for (const day of ['16', '16', '13', '28', '11', '15']) await fireEvent.press(screen.getByText(day))
  expect(invalid.mock.calls).toEqual([['tooShort'], ['disabled'], ['tooLong'], ['disabled']])
  expect(change.mock.calls).toEqual([
    [{ start: '2024-02-16', end: null }], [{ start: '2024-02-15', end: '2024-02-16' }],
  ])
})

const adjust = (name: string, actionName: string) =>
  fireEvent(screen.getByLabelText(name), 'accessibilityAction', { nativeEvent: { actionName } })

test('wheel actions skip disabled choices, stop at boundaries and follow replacements', async () => {
  const options = [{ label: 'S', value: 's' }, { label: 'M', value: 'm', disabled: true }, { label: 'L', value: 'l' }]
  const change = jest.fn()
  await render(<WheelPicker accessibilityLabel="Size" options={options} onValueChange={change} />)
  await adjust('Size', 'increment')
  await adjust('Size', 'increment')
  expect(change.mock.calls).toEqual([['l']])
  expect(screen.getByLabelText('Size')).toHaveAccessibilityValue({ text: 'L' })
  await screen.rerender(<WheelPicker accessibilityLabel="Size" options={[]} />)
  expect(screen.getByLabelText('Size')).toBeDisabled()
})

test('time picker converts noon and midnight and commits zero-padded 24h time', async () => {
  const change = jest.fn()
  await render(<TimePicker defaultValue="00:00" minuteStep={15} hour12 onValueChange={change} />)
  expect(screen.getByLabelText('Hours')).toHaveAccessibilityValue({ text: '12' })
  await adjust('Period', 'increment')
  await adjust('Minutes', 'increment')
  await adjust('Hours', 'decrement')
  await adjust('Period', 'decrement')
  expect(change.mock.calls).toEqual([['12:00'], ['12:15'], ['23:15'], ['11:15']])
})

test('time wheels align to a nonzero initial value and settle only after a user drag', async () => {
  const change = jest.fn()
  await render(<TimePicker testID="clock" defaultValue="09:30" minuteStep={5}
    wheelProps={{ itemHeight: 40 }} onValueChange={change} />)
  const wheel = (unit: string) => screen.getByTestId('clock-' + unit + '-scroll', { includeHiddenElements: true })
  expect(wheel('hours').props.contentOffset).toEqual({ x: 0, y: 360 })
  expect(wheel('minutes').props.contentOffset).toEqual({ x: 0, y: 240 })
  const done = { nativeEvent: { contentOffset: { x: 0, y: 403 } } }
  await fireEvent(wheel('hours'), 'momentumScrollEnd', done)
  expect(change).not.toHaveBeenCalled()
  await fireEvent(wheel('hours'), 'scrollBeginDrag')
  await fireEvent(wheel('hours'), 'momentumScrollEnd', done)
  await fireEvent(wheel('hours'), 'momentumScrollEnd', done)
  expect(change.mock.calls).toEqual([['10:30']])
  expect(screen.getByLabelText('Hours')).toHaveAccessibilityValue({ text: '10' })
})
