import { AppState, Text } from 'react-native'
import type { AppStateStatus } from 'react-native'
import { act, fireEvent, render, screen } from '@testing-library/react-native'
import { Avatar, initialsFor } from '@madreir/react-native-headless-ui/avatar'
import { Countdown } from '@madreir/react-native-headless-ui/countdown'
import { HoldToConfirm } from '@madreir/react-native-headless-ui/hold-to-confirm'
import { Pressable } from '@madreir/react-native-headless-ui/pressable'
import { Progress } from '@madreir/react-native-headless-ui/progress'
import { Skeleton } from '@madreir/react-native-headless-ui/skeleton'

afterEach(() => { jest.useRealTimers(); jest.restoreAllMocks() })

test('progress clamps to its range and passes a normalized fraction to a custom renderer', async () => {
  await render(<Progress value={110} max={90} min={10}>{({ fraction }) => <Text>{fraction}</Text>}</Progress>)
  expect(screen.getByRole('progressbar')).toHaveAccessibilityValue({ min: 10, max: 90, now: 90 })
  expect(screen.getByText('1')).toBeVisible()
  await screen.rerender(<Progress value={null} />)
  expect(screen.getByRole('progressbar')).toBeBusy()
})

test('non-finite bounds never become native widths or accessibility values', async () => {
  await render(<Progress min={NaN} max={Infinity} value={25} />)
  expect(screen.getByRole('progressbar')).toHaveAccessibilityValue({ min: 0, max: 100, now: 25 })
})

test('skeleton maintains child state while suppressing accessibility until loaded', async () => {
  await render(<Skeleton duration={0}><Text>Balance</Text></Skeleton>)
  expect(screen.queryByText('Balance')).toBeNull()
  expect(screen.getByText('Balance', { includeHiddenElements: true })).not.toBeVisible()
  await screen.rerender(<Skeleton loading={false}><Text>Balance</Text></Skeleton>)
  expect(screen.getByText('Balance')).toBeVisible()
})

test('avatar uses initials and resets its fallback state for a new image', async () => {
  expect(initialsFor('  Ana   María  López ')).toBe('AL')
  expect(initialsFor('🌿')).toBe('🌿')
  const avatar = (uri: string) => <Avatar name="Ana López" source={{ uri }} imageProps={{ testID: 'photo' }}
    renderFallback={({ status }) => <Text>{status}</Text>} />
  await render(avatar('first.png'))
  expect(screen.getByText('loading')).toBeVisible()
  await fireEvent(screen.getByTestId('photo'), 'error', { nativeEvent: { error: 'missing' } })
  expect(screen.getByText('error')).toBeVisible()
  await screen.rerender(avatar('second.png'))
  await fireEvent(screen.getByTestId('photo'), 'load')
  expect(screen.queryByText('loading')).toBeNull()
  expect(screen.getByRole('image', { name: 'Ana López' })).toBeVisible()
})

test('countdown holds its remaining time, completes once and resets without starting', async () => {
  jest.useFakeTimers()
  const done = jest.fn()
  await render(
    <Countdown duration={2300} onComplete={done}>
      {({ running, finished, start, pause, reset, seconds }) => <>
        <Text>Left {seconds}</Text>
        <Pressable onPress={running ? pause : finished ? () => reset(false) : start}>
          <Text>{running ? 'Pause' : finished ? 'Reset' : 'Start'}</Text>
        </Pressable>
      </>}
    </Countdown>,
  )
  await act(() => { jest.advanceTimersByTime(600) })
  await fireEvent.press(screen.getByText('Pause'))
  await act(() => { jest.advanceTimersByTime(10000) })
  expect(screen.getByText('Left 2')).toBeVisible()
  await fireEvent.press(screen.getByText('Start'))
  await act(() => { jest.advanceTimersByTime(1699) })
  expect(done).not.toHaveBeenCalled()
  await act(() => { jest.advanceTimersByTime(1) })
  expect(done).toHaveBeenCalledTimes(1)
  await fireEvent.press(screen.getByText('Reset'))
  await act(() => { jest.advanceTimersByTime(5000) })
  expect(screen.getByText('Left 3')).toBeVisible()
  expect(done).toHaveBeenCalledTimes(1)
})

test('short presses never confirm and an explicit accessibility action is available', async () => {
  const confirm = jest.fn()
  await render(<HoldToConfirm onConfirm={confirm}><Text>Hold</Text></HoldToConfirm>)
  await fireEvent.press(screen.getByText('Hold'))
  expect(confirm).not.toHaveBeenCalled()
  await fireEvent(screen.getByRole('button'), 'accessibilityAction', { nativeEvent: { actionName: 'confirm' } })
  expect(confirm).toHaveBeenCalledTimes(1)
})

test('a hold has one outcome even when accessibility and touch overlap', async () => {
  const confirm = jest.fn()
  const cancel = jest.fn()
  const custom = jest.fn()
  await render(<HoldToConfirm onConfirm={confirm} onCancel={cancel} onAccessibilityAction={custom}>
    {({ confirmed }) => <Text>{confirmed ? 'Done' : 'Hold'}</Text>}
  </HoldToConfirm>)
  const button = screen.getByRole('button')
  await fireEvent(button, 'pressIn')
  await fireEvent(button, 'pressOut')
  expect(cancel).toHaveBeenCalledTimes(1)
  await fireEvent(button, 'pressIn')
  await fireEvent(button, 'accessibilityAction', { nativeEvent: { actionName: 'confirm' } })
  await fireEvent(button, 'longPress')
  expect(screen.getByText('Done')).toBeVisible()
  await fireEvent(button, 'pressOut')
  expect(screen.getByText('Hold')).toBeVisible()
  expect(confirm).toHaveBeenCalledTimes(1)
  expect(cancel).toHaveBeenCalledTimes(1)
  await fireEvent(button, 'accessibilityAction', { nativeEvent: { actionName: 'details' } })
  expect(custom).toHaveBeenCalledTimes(1)
})

test('disabling or backgrounding a hold cancels it and rejects a late long press', async () => {
  const confirm = jest.fn()
  const cancel = jest.fn()
  let background: (state: AppStateStatus) => void = () => {}
  const remove = jest.fn()
  jest.spyOn(AppState, 'addEventListener').mockImplementation((type, listener) => {
    if (type === 'change') background = listener as (state: AppStateStatus) => void
    return { remove }
  })
  const hold = (disabled: boolean) => <HoldToConfirm accessibilityState={{ disabled }}
    onConfirm={confirm} onCancel={cancel}><Text>Hold</Text></HoldToConfirm>
  await render(hold(false))
  const button = screen.getByRole('button')
  await fireEvent(button, 'pressIn')
  await act(() => { background('inactive'); background('background') })
  await fireEvent(button, 'longPress')
  await fireEvent(button, 'pressOut')
  expect(cancel).toHaveBeenCalledTimes(1)
  await act(() => { background('active') })
  await fireEvent(button, 'pressIn')
  await screen.rerender(hold(true))
  await fireEvent(button, 'accessibilityAction', { nativeEvent: { actionName: 'confirm' } })
  await screen.rerender(hold(false))
  await fireEvent(button, 'longPress')
  expect(cancel).toHaveBeenCalledTimes(2)
  expect(confirm).not.toHaveBeenCalled()
  await screen.unmount()
  expect(remove).toHaveBeenCalled()
})
