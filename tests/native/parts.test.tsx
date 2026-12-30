import { createRef } from 'react'
import { Text, TextInput, View } from 'react-native'
import { act, fireEvent, render, renderHook, screen } from '@testing-library/react-native'
import { Parts, usePressableState, type PartProps, type PartStyles } from '@madreir/react-native-headless-ui/parts'
import { AnimatedParts } from '@madreir/react-native-headless-ui/reanimated'
import { ReanimatedSkeleton, useReanimatedHold } from '@madreir/react-native-headless-ui/reanimated/motion'
import { HoldToConfirm } from '@madreir/react-native-headless-ui/hold-to-confirm'
import { Field } from '@madreir/react-native-headless-ui/field'
import { Progress } from '@madreir/react-native-headless-ui/progress'
import { Rating } from '@madreir/react-native-headless-ui/rating'
import { Checkbox } from '@madreir/react-native-headless-ui/checkbox'

jest.mock('react-native-worklets', () => require('react-native-worklets/src/mock'))
jest.mock('react-native-reanimated', () => require('react-native-reanimated/mock'))

const styles: PartStyles = {
  'Rating.label': { fontSize: 26 },
  'Rating.root': { padding: 14 },
}

const invalidView: PartStyles = {
  // @ts-expect-error a view does not have a font family
  'Avatar.root': { fontFamily: 'Example' },
}
const invalidName: PartStyles = {
  // @ts-expect-error invalid names must be detected in consumer code
  'Rating.missing': {},
}

test('scopes override one key and preserve siblings, native behavior and structural styles', async () => {
  const change = jest.fn()
  await render(<>
    <Parts styles={styles}>
      <Parts styles={{ 'Rating.label': { fontSize: 18 } }}>
        <Rating accessibilityLabel="Comfort" value={1} onValueChange={change} max={2} />
      </Parts>
    </Parts>
    <Rating accessibilityLabel="Service" value={0} max={1} />
  </>)
  const rating = screen.getByLabelText('Comfort')
  expect(rating).toHaveStyle({ padding: 14, flexDirection: 'row' })
  expect(screen.getByText('★', { includeHiddenElements: true })).toHaveStyle({ fontSize: 18 })
  expect(screen.getByLabelText('Service')).not.toHaveStyle({ padding: 14 })
  await fireEvent(rating, 'accessibilityAction', { nativeEvent: { actionName: 'increment' } })
  expect(change).toHaveBeenCalledWith(2)
  expect(rating.props.accessibilityValue.now).toBe(1)
})

test('custom input forwards the controlled value, label, ref and handlers through an animated scope', async () => {
  const change = jest.fn()
  const ref = createRef<React.ComponentRef<typeof TextInput>>()
  const input = jest.fn((props: PartProps<'Field.input'>) => <TextInput {...props} testID="replacement" />)
  await render(<AnimatedParts components={{ 'Field.input': input }} styles={{ 'Field.error': { fontSize: 17 } }}>
    <Field label="Name" error="Required" inputProps={{ ref, value: 'A', onChangeText: change }} />
  </AnimatedParts>)
  const field = screen.getByTestId('replacement')
  expect(input.mock.calls[0][0].ref).toBe(ref)
  expect(field.props.accessibilityLabel ?? field.props.accessibilityLabelledBy).toBeTruthy()
  expect(screen.getByRole('alert')).toHaveStyle({ fontSize: 17 })
  await fireEvent.changeText(field, 'B')
  expect(change).toHaveBeenCalledWith('B')
  expect(field.props.value).toBe('A')
  await screen.unmount()
  expect(ref.current).toBeNull()
})

test('animated hosts preserve disabled and controlled state and update press feedback', async () => {
  const change = jest.fn()
  const view = (disabled: boolean) => <AnimatedParts styles={{ 'Checkbox.root': { minWidth: 48 } }}>
    <Checkbox checked={false} onCheckedChange={change} disabled={disabled}>
      {({ pressed }) => <Text>{pressed ? 'Down' : 'Up'}</Text>}
    </Checkbox>
  </AnimatedParts>
  await render(view(true))
  const box = () => screen.getByRole('checkbox')
  expect(box()).toHaveStyle({ minWidth: 48 })
  await fireEvent.press(box())
  expect(change).not.toHaveBeenCalled()
  await screen.rerender(view(false))
  await fireEvent(box(), 'pressIn')
  expect(screen.getByText('Down')).toBeOnTheScreen()
  await fireEvent(box(), 'pressOut')
  await fireEvent.press(box())
  expect(change.mock.calls).toEqual([[true]])
  expect(box()).not.toBeChecked()
})

test('a custom progress fill can change orientation without losing accessible bounds', async () => {
  const Fill = (props: PartProps<'Progress.fill'>) => <View {...props} testID="fill" />
  await render(<Parts components={{ 'Progress.fill': Fill }} styles={{ 'Progress.fill': { height: '50%', width: 4 } }}>
    <Progress value={5} max={10} />
  </Parts>)
  expect(screen.getByTestId('fill')).toHaveStyle({ width: 4, height: '50%' })
  expect(screen.getByRole('progressbar').props.accessibilityValue).toMatchObject({ min: 0, max: 10, now: 5 })
})

test('Reanimated skeleton hides the real content only while loading', async () => {
  const view = (loading: boolean) => <ReanimatedSkeleton loading={loading}><Text>Ready</Text></ReanimatedSkeleton>
  await render(view(true))
  expect(screen.queryByText('Ready')).toBeNull()
  await screen.rerender(view(false))
  expect(screen.getByText('Ready')).toBeVisible()
})

test('hold motion resets on cancellation, disable and unmount and only confirms once', async () => {
  const { result } = await renderHook(useReanimatedHold)
  const { progress, motion } = result.current
  const confirm = jest.fn()
  const cancel = jest.fn()
  const view = (disabled = false) => <HoldToConfirm disabled={disabled} onConfirm={confirm} onCancel={cancel} motion={motion}>
    <Text>Hold</Text>
  </HoldToConfirm>
  await render(view())
  const press = (event: string) => fireEvent(screen.getByRole('button'), event)
  await press('pressIn')
  await screen.rerender(view(true))
  expect(cancel).toHaveBeenCalledTimes(1)
  expect(progress.get()).toBe(0)
  await screen.rerender(view())
  await press('pressIn')
  await press('longPress')
  await press('longPress')
  expect(confirm).toHaveBeenCalledTimes(1)
  expect(progress.get()).toBe(1)
  await act(() => screen.unmount())
  expect(progress.get()).toBe(0)
})

test('repeated custom hosts observe their own state, including declined controlled updates', async () => {
  function Star(props: PartProps<'Rating.label'>) {
    const state = usePressableState()
    return <Text {...props}>{String(state?.value)}-{state?.filled ? 'full' : 'empty'}</Text>
  }
  const view = (value: number) => <AnimatedParts components={{ 'Rating.label': Star }}>
    <Rating accessibilityLabel="Comfort" max={2} value={value} />
  </AnimatedParts>
  await render(view(1))
  const label = (name: string) => screen.getByText(name, { includeHiddenElements: true })
  expect(label('1-full')).toBeOnTheScreen()
  expect(label('2-empty')).toBeOnTheScreen()
  await screen.rerender(view(2))
  expect(label('2-full')).toBeOnTheScreen()
})
