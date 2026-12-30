import { Text } from 'react-native'
import { fireEvent, render, screen } from '@testing-library/react-native'
import { ColorPicker } from '@madreir/react-native-headless-ui/color-picker'
import { Pressable } from '@madreir/react-native-headless-ui/pressable'

test('gray colors remember the chosen hue until saturation returns', async () => {
  const change = jest.fn()
  await render(<ColorPicker defaultValue="#FFF" onValueChange={change}>
    {({ value, channel }) => (
      <>
        <Text>{value}</Text>
        <Pressable onPress={() => channel('hue').onValueChange(120)}><Text>Green</Text></Pressable>
        <Pressable onPress={() => channel('saturation').onValueChange(100)}><Text>Saturate</Text></Pressable>
      </>
    )}
  </ColorPicker>)
  await fireEvent.press(screen.getByText('Green'))
  expect(change).not.toHaveBeenCalled()
  await fireEvent.press(screen.getByText('Saturate'))
  expect(change.mock.calls).toEqual([['#00FF00']])
  expect(screen.getByText('#00FF00')).toBeVisible()
})

test('controlled swatches are accessible and respect disabled or invalid choices', async () => {
  const change = jest.fn()
  const view = (disabled: boolean) => <ColorPicker value="#F00" disabled={disabled} onValueChange={change}>
    {({ swatch }) => (
      <>
        <Pressable {...swatch('#FF0000', 'Red')} />
        <Pressable {...swatch('#00F8', 'Blue')} />
        <Pressable {...swatch('bad color', 'Invalid')} />
      </>
    )}
  </ColorPicker>
  await render(view(false))
  expect(screen.getByLabelText('Invalid')).toBeDisabled()
  await fireEvent.press(screen.getByLabelText('Blue'))
  expect(screen.getByRole('radio', { name: 'Red' })).toBeChecked()
  await screen.rerender(view(true))
  await fireEvent.press(screen.getByLabelText('Blue'))
  expect(change.mock.calls).toEqual([['#0000FF88']])
})
