import { Platform, Text } from 'react-native'
import { fireEvent, render, screen } from '@testing-library/react-native'
import { formatMaskedValue, MaskedInput } from '@madreir/react-native-headless-ui/masked-input'
import { TextArea } from '@madreir/react-native-headless-ui/text-area'

test('mask binds raw data to the owner, formatted data to native listeners and completes once per edit', async () => {
  const value = jest.fn()
  const display = jest.fn()
  const complete = jest.fn()
  await render(<MaskedInput accessibilityLabel="Code" mask="AA-###" onValueChange={value} onChangeText={display} onComplete={complete} />)
  const input = screen.getByLabelText('Code')
  await fireEvent.changeText(input, 'TV')
  await fireEvent.changeText(input, 'TV123')
  await fireEvent.changeText(input, 'TV-1234')
  expect(input).toHaveDisplayValue('TV-123')
  expect(value.mock.calls).toEqual([['TV'], ['TV123']])
  expect(display.mock.calls).toEqual([['TV'], ['TV-123']])
  expect(complete.mock.calls).toEqual([['TV123']])
  expect(formatMaskedValue('TV123', 'AA-###')).toBe('TV-123')
})

test('mask respects controlled values, caller selections, mask replacements and disabled inputs', async () => {
  const onValueChange = jest.fn()
  const props = { accessibilityLabel: 'Code', mask: '## ##', value: '1234', onValueChange }
  await render(<MaskedInput {...props} selection={{ start: 2 }} />)
  await fireEvent.changeText(screen.getByLabelText('Code'), '1234')
  expect(onValueChange.mock.calls).toEqual([['124']])
  expect(screen.getByLabelText('Code')).toHaveDisplayValue('12 34')
  await screen.rerender(<MaskedInput {...props} mask="###-#" disabled />)
  expect(screen.getByLabelText('Code')).toHaveDisplayValue('123-4')
  await fireEvent.changeText(screen.getByLabelText('Code'), '123')
  expect(onValueChange).toHaveBeenCalledTimes(1)
})

test('iOS preserves intrinsic layout on replacement even when UIKit reports the old content size', async () => {
  const layout = jest.fn()
  const view = (value: string) => <TextArea accessibilityLabel="Notes" value={value}
    minHeight={76} maxHeight={126} onLayout={layout}
    renderFooter={({ height, scrollable }) => <Text>{height} {scrollable ? 'scroll' : 'grow'}</Text>} />
  await render(view(''))
  await screen.rerender(view('Long\ntext\nfrom\nthe\nclipboard\n!'))
  const input = screen.getByLabelText('Notes')
  const size = (height: number) => fireEvent(input, 'layout', { nativeEvent: { layout: { height } } })
  await size(126)
  await fireEvent(input, 'contentSizeChange', { nativeEvent: { contentSize: { height: 23 } } })
  expect(input).not.toHaveStyle({ height: 76 })
  expect(input).toHaveProp('scrollEnabled', true)
  expect(screen.getByText('126 scroll')).toBeVisible()
  await fireEvent.changeText(input, 'Short')
  await screen.rerender(view('Short'))
  await size(76)
  expect(input).toHaveProp('scrollEnabled', false)
  expect(screen.getByText('76 grow')).toBeVisible()
  expect(layout).toHaveBeenCalledTimes(2)
})

const originalOS = Platform.OS
afterEach(() => { Object.defineProperty(Platform, 'OS', { configurable: true, value: originalOS }) })

test('Android text area grows to its limit, enables scrolling, then shrinks again', async () => {
  Object.defineProperty(Platform, 'OS', { configurable: true, value: 'android' })
  const measured = jest.fn()
  await render(<TextArea accessibilityLabel="Notes" defaultValue="An itinerary" minHeight={40} maxHeight={96} onContentSizeChange={measured} />)
  const input = screen.getByLabelText('Notes')
  const measure = (height: number) => fireEvent(input, 'contentSizeChange', { nativeEvent: { contentSize: { height } } })
  await measure(64.5)
  expect(input).toHaveStyle({ height: 65 })
  expect(input).toHaveProp('scrollEnabled', false)
  await measure(178)
  expect(input).toHaveStyle({ height: 96 })
  expect(input).toHaveProp('scrollEnabled', true)
  await measure(21)
  expect(input).toHaveStyle({ height: 40 })
  expect(input).toHaveProp('scrollEnabled', false)
  expect(measured).toHaveBeenCalledTimes(3)
})

test('a controlled clear forgets the previous text height even without another native size event', async () => {
  Object.defineProperty(Platform, 'OS', { configurable: true, value: 'android' })
  const view = (value: string) => <TextArea accessibilityLabel="Notes" value={value} minHeight={76} maxHeight={126} />
  await render(view('A long itinerary'))
  const input = screen.getByLabelText('Notes')
  await fireEvent(input, 'contentSizeChange', { nativeEvent: { contentSize: { height: 245 } } })
  expect(input).toHaveProp('scrollEnabled', true)
  await screen.rerender(view(''))
  expect(input).toHaveProp('scrollEnabled', false)
  expect(input).not.toHaveStyle({ height: 126 })
  await screen.rerender(view('Short'))
  expect(input).toHaveProp('scrollEnabled', false)
})

test('text area does not split a surrogate pair on a truncated paste and forwards focus', async () => {
  const value = jest.fn()
  await render(<TextArea accessibilityLabel="Notes" maxLength={3} onValueChange={value}
    renderFooter={({ remaining, focused }) => <Text>{remaining} {focused ? 'editing' : 'left'}</Text>} />)
  const input = screen.getByLabelText('Notes')
  await fireEvent(input, 'focus')
  await fireEvent.changeText(input, 'AB🌳')
  expect(value.mock.calls).toEqual([['AB']])
  expect(screen.getByText('1 editing')).toBeVisible()
  await fireEvent(input, 'blur')
  expect(screen.getByText('1 left')).toBeVisible()
})
