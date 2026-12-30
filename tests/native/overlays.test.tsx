import type { ComponentRef } from 'react'
import { AccessibilityInfo, I18nManager, PanResponder, Platform, Text, View } from 'react-native'
import type { GestureResponderEvent, PanResponderGestureState } from 'react-native'
import { act, fireEvent, render, screen } from '@testing-library/react-native'
import { Dialog, DialogBackdrop, DialogClose, DialogContent } from '@madreir/react-native-headless-ui/dialog'
import { Popover } from '@madreir/react-native-headless-ui/popover'
import { Menu } from '@madreir/react-native-headless-ui/menu'
import { Tooltip } from '@madreir/react-native-headless-ui/tooltip'
import { Toast, ToastProvider, useToast } from '@madreir/react-native-headless-ui/toast'
import { AlertDialog } from '@madreir/react-native-headless-ui/alert-dialog'
import { Drawer } from '@madreir/react-native-headless-ui/drawer'
import { Pressable } from '@madreir/react-native-headless-ui/pressable'

afterEach(() => jest.useRealTimers())

type MeasureInWindow = ComponentRef<typeof View>['measureInWindow']

test('non-dismissible dialog guards escape and backdrop but retains its explicit close', async () => {
  const onOpenChange = jest.fn()
  await render(
    <Dialog trigger={<Text>Show</Text>} dismissible={false} onOpenChange={onOpenChange}>
      <DialogBackdrop testID="backdrop" />
      <DialogContent testID="content">
        <DialogClose><Text>Done</Text></DialogClose>
      </DialogContent>
    </Dialog>,
  )
  await fireEvent.press(screen.getByText('Show'))
  await fireEvent.press(screen.getByTestId('backdrop', { includeHiddenElements: true }))
  await fireEvent(screen.getByTestId('content'), 'accessibilityEscape')
  expect(onOpenChange.mock.calls).toEqual([[true]])
  await fireEvent.press(screen.getByText('Done'))
  expect(onOpenChange.mock.calls).toEqual([[true], [false]])
})

test('sheet presentation exposes placement and a close action', async () => {
  await render(
    <Popover trigger={<Text>Anchor</Text>} presentation="sheet">
      {({ close, placement }) => <Pressable onPress={close}><Text>{placement}</Text></Pressable>}
    </Popover>,
  )
  await fireEvent.press(screen.getByText('Anchor'))
  await fireEvent.press(screen.getByText('sheet'))
  expect(screen.queryByText('sheet')).toBeNull()
})

test('popover waits for content size, accounts for the modal origin and flips when space runs out', async () => {
  const measure = jest.mocked<MeasureInWindow>(View.prototype.measureInWindow)
  measure.mockImplementationOnce((reply) => reply(10, 30, 360, 600))
    .mockImplementationOnce((reply) => reply(80, 60, 50, 40))
  await render(
    <Popover defaultOpen trigger={<Text>Fare</Text>} side="top" gap={8} padding={12} align="start"
      insets={{ bottom: 20 }} contentProps={{ testID: 'fare-panel' }}>
      {({ placement, anchorWidth }) => <Text>{placement} · {anchorWidth}</Text>}
    </Popover>,
  )
  const panel = screen.getByTestId('fare-panel', { includeHiddenElements: true })
  expect(panel).not.toBeVisible()
  await fireEvent.layout(panel, { width: 100, height: 110 })
  expect(screen.getByText('bottom · 50')).toBeVisible()
  expect(panel).toHaveStyle({ top: 78, left: 70, maxWidth: 336, maxHeight: 490 })
  await fireEvent.layout(panel, { width: 90, height: 8 })
  expect(screen.getByText('top · 50')).toBeVisible()
  expect(panel).toHaveStyle({ top: 14, left: 70, maxHeight: 10 })
})

test('an earlier anchor measurement cannot overwrite the latest modal layout', async () => {
  const measure = jest.mocked<MeasureInWindow>(View.prototype.measureInWindow)
  let delayed!: Parameters<MeasureInWindow>[0]
  measure.mockImplementationOnce((reply) => reply(0, 0, 350, 600))
    .mockImplementationOnce((reply) => { delayed = reply })
  await render(
    <Popover defaultOpen trigger={<Text>Menu</Text>} contentProps={{ testID: 'menu-panel' }}>
      {({ anchorWidth }) => <Text>Button width {anchorWidth}</Text>}
    </Popover>,
  )
  const panel = screen.getByTestId('menu-panel', { includeHiddenElements: true })
  const viewport = panel.parent!
  await fireEvent.layout(panel, { width: 120, height: 100 })
  measure.mockImplementationOnce((reply) => reply(0, 0, 600, 350))
    .mockImplementationOnce((reply) => reply(430, 50, 60, 44))
  await fireEvent.layout(viewport, { width: 600, height: 350 })
  expect(panel).toHaveStyle({ left: 400, top: 100 })
  await act(() => delayed(12, 100, 120, 44))
  expect(screen.getByText('Button width 60')).toBeVisible()
  expect(panel).toHaveStyle({ left: 400, top: 100 })
})

test('the accessible alternative to a long press opens a sheet and preserves inset and layout props', async () => {
  const resize = jest.fn()
  const changes = jest.fn()
  const example = (disabled: boolean) => (
    <Popover trigger={<Text>Fare rules</Text>} disabled={disabled} openOn="longPress" presentation="sheet"
      triggerProps={{ testID: 'fare' }} onOpenChange={changes} insets={{ left: 12, right: 16, bottom: 30 }}
      contentProps={{ testID: 'rules', onLayout: resize }}>
      <Text>Refundable until departure</Text>
    </Popover>
  )
  await render(example(false))
  const trigger = screen.getByTestId('fare')
  await fireEvent.press(trigger)
  expect(screen.queryByTestId('rules')).toBeNull()
  await fireEvent(trigger, 'accessibilityTap')
  const content = screen.getByTestId('rules')
  expect(content).toHaveStyle({ bottom: 30, start: 12, end: 16 })
  await fireEvent.layout(content, { width: 292, height: 110 })
  expect(resize).toHaveBeenCalledTimes(1)
  await fireEvent(content, 'accessibilityEscape')
  expect(screen.queryByTestId('rules')).toBeNull()
  await fireEvent(trigger, 'longPress')
  expect(screen.getByText('Refundable until departure')).toBeVisible()
  await screen.rerender(example(true))
  expect(screen.getByTestId('fare')).toBeDisabled()
  expect(screen.queryByTestId('rules')).toBeNull()
  await screen.rerender(example(false))
  expect(screen.queryByTestId('rules')).toBeNull()
  expect(changes.mock.calls).toEqual([[true], [false], [true], [false]])
})

test('empty menu is disabled', async () => {
  await render(<Menu items={[]} trigger={<Text>More</Text>} />)
  expect(screen.getByRole('button')).toBeDisabled()
})

test('checkable menu items may keep the menu open and disabled actions never run', async () => {
  const onSelect = jest.fn()
  await render(<Menu trigger={<Text>More</Text>} onSelect={onSelect} presentation="sheet" items={[
    { id: 'hidden', label: 'Hidden', disabled: true },
    { id: 'star', label: 'Star', checked: true, closeOnSelect: false },
    { id: 'save', label: 'Save' },
  ]} />)
  await fireEvent.press(screen.getByText('More'))
  expect(screen.getByRole('checkbox')).toBeChecked()
  for (const label of ['Hidden', 'Star', 'Save']) await fireEvent.press(screen.getByText(label))
  expect(onSelect.mock.calls.map(([item]) => item.id)).toEqual(['star', 'save'])
  expect(screen.queryByText('Star')).toBeNull()
})

test('tooltip auto-dismisses and exposes the same hint to accessibility services', async () => {
  jest.useFakeTimers()
  const onOpenChange = jest.fn()
  await render(<Tooltip label="More info" trigger={<Text>Tap</Text>} openOn="press" duration={800} onOpenChange={onOpenChange} />)
  await fireEvent.press(screen.getByHintText('More info'))
  await act(() => { jest.advanceTimersByTime(799) })
  expect(onOpenChange.mock.calls).toEqual([[true]])
  await act(() => { jest.advanceTimersByTime(1) })
  expect(onOpenChange.mock.calls).toEqual([[true], [false]])
})

test('Android reading time can extend a tooltip and a persistent toast never times out', async () => {
  jest.useFakeTimers()
  const original = Platform.OS
  const recommended = jest.spyOn(AccessibilityInfo, 'getRecommendedTimeoutMillis').mockResolvedValue(10000)
  const dismiss = jest.fn()
  const change = jest.fn()
  try {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: 'android' })
    await render(<>
      <Tooltip label="More" trigger={<Text>Info</Text>} defaultOpen duration={3000} onOpenChange={change} />
      <Toast duration={0} onDismiss={dismiss}><Text>Wait</Text></Toast>
    </>)
    expect(recommended.mock.calls).toEqual([[3000]])
    await act(() => { jest.advanceTimersByTime(9999) })
    expect(change).not.toHaveBeenCalled()
    await act(() => { jest.advanceTimersByTime(1) })
    expect(change).toHaveBeenCalledWith(false)
    expect(dismiss).not.toHaveBeenCalled()
  } finally {
    recommended.mockRestore()
    Object.defineProperty(Platform, 'OS', { configurable: true, value: original })
  }
})

test('alert dialog locks pending actions, rejects without closing and accepts a retry', async () => {
  let reject!: (reason: Error) => void
  const onConfirm = jest.fn().mockImplementationOnce(() => new Promise((_, no) => { reject = no }))
  const onError = jest.fn()
  const onOpenChange = jest.fn()
  await render(<AlertDialog defaultOpen title="Save?" onConfirm={onConfirm} onError={onError} onOpenChange={onOpenChange} />)
  await fireEvent.press(screen.getByText('Confirm'))
  await fireEvent.press(screen.getByText('Confirm'))
  await fireEvent.press(screen.getByText('Cancel'))
  expect(onConfirm).toHaveBeenCalledTimes(1)
  await act(async () => reject(new Error('Offline')))
  expect(onError).toHaveBeenCalledTimes(1)
  expect(onOpenChange).not.toHaveBeenCalled()
  await fireEvent.press(screen.getByText('Confirm'))
  expect(onOpenChange.mock.calls).toEqual([[false]])
})

test('a refused confirmation stays open and can be cancelled and reopened with custom actions', async () => {
  const cancel = jest.fn()
  const confirm = jest.fn(() => false)
  const opened = jest.fn()
  await render(
    <AlertDialog title="Leave?" trigger={<Text>Exit</Text>} onConfirm={confirm} onCancel={cancel} onOpenChange={opened}>
      {({ cancel, confirm }) => <>
        <Pressable onPress={confirm}><Text>Leave now</Text></Pressable>
        <Pressable onPress={cancel}><Text>Stay</Text></Pressable>
      </>}
    </AlertDialog>,
  )
  await fireEvent.press(screen.getByText('Exit'))
  await fireEvent.press(screen.getByText('Leave now'))
  expect(confirm).toHaveBeenCalledTimes(1)
  expect(cancel).not.toHaveBeenCalled()
  await fireEvent.press(screen.getByText('Stay'))
  expect(cancel).toHaveBeenCalledTimes(1)
  expect(screen.queryByText('Stay')).toBeNull()
  await fireEvent.press(screen.getByText('Exit'))
  expect(screen.getByText('Stay')).toBeVisible()
  expect(opened.mock.calls).toEqual([[true], [false], [true]])
})

test('resolving a previous confirmation cannot close a new dialog', async () => {
  let resolve!: () => void
  const onConfirm = () => new Promise<void>((yes) => { resolve = yes })
  const onOpenChange = jest.fn()
  const dialog = (open: boolean) => <AlertDialog open={open} title="Save?" onConfirm={onConfirm} onOpenChange={onOpenChange} />
  await render(dialog(true))
  await fireEvent.press(screen.getByText('Confirm'))
  await screen.rerender(dialog(false))
  await screen.rerender(dialog(true))
  await act(async () => resolve())
  expect(onOpenChange).not.toHaveBeenCalled()
  expect(screen.getByText('Confirm')).toBeEnabled()
})

test('external close and unmount abort pending confirmations without reporting an error', async () => {
  const signals: AbortSignal[] = []
  const onError = jest.fn()
  const onConfirm = (signal: AbortSignal) => new Promise<void>((_, reject) => {
    signals.push(signal)
    signal.addEventListener('abort', () => reject(new Error('Cancelled')))
  })
  const dialog = (open: boolean) => <AlertDialog open={open} title="Apply?" onConfirm={onConfirm} onError={onError} />
  await render(dialog(true))
  await fireEvent.press(screen.getByText('Confirm'))
  expect(signals[0].aborted).toBe(false)
  await screen.rerender(dialog(false))
  expect(signals[0].aborted).toBe(true)
  await screen.rerender(dialog(true))
  await fireEvent.press(screen.getByText('Confirm'))
  expect(signals[1].aborted).toBe(false)
  await screen.unmount()
  expect(signals[1].aborted).toBe(true)
  expect(onError).not.toHaveBeenCalled()
})

test('a toast resumes the remaining time after a pause', async () => {
  jest.useFakeTimers()
  const onDismiss = jest.fn()
  await render(
    <Toast duration={1000} onDismiss={onDismiss}>
      {({ paused, pause, resume }) => <Pressable onPress={paused ? resume : pause}><Text>{paused ? 'Play' : 'Pause'}</Text></Pressable>}
    </Toast>,
  )
  await act(() => { jest.advanceTimersByTime(400) })
  await fireEvent.press(screen.getByText('Pause'))
  await act(() => { jest.advanceTimersByTime(5000) })
  await fireEvent.press(screen.getByText('Play'))
  await act(() => { jest.advanceTimersByTime(599) })
  expect(onDismiss).not.toHaveBeenCalled()
  await act(() => { jest.advanceTimersByTime(1) })
  expect(onDismiss).toHaveBeenCalledTimes(1)
})

test('toast queue updates in place by id and advances in order', async () => {
  function Buttons() {
    const { show } = useToast()
    return <Pressable onPress={() => {
      show({ title: 'Saving', id: 'save' })
      show('Next')
      show({ title: 'Saved', id: 'save' })
    }}><Text>Run</Text></Pressable>
  }
  await render(<ToastProvider duration={0} renderToast={({ title, dismiss }) => (
    <Pressable onPress={dismiss}><Text>{title}</Text></Pressable>
  )}><Buttons /></ToastProvider>)
  await fireEvent.press(screen.getByText('Run'))
  expect(screen.queryByText('Saving')).toBeNull()
  await fireEvent.press(screen.getByText('Saved'))
  await fireEvent.press(screen.getByText('Next'))
  expect(screen.queryByText('Next')).toBeNull()
})

test('controlled drawer can reject a close request', async () => {
  const change = jest.fn()
  await render(<Drawer open onOpenChange={change}>{({ close }) => <Pressable onPress={close}><Text>Done</Text></Pressable>}</Drawer>)
  await fireEvent.press(screen.getByText('Done'))
  expect(change.mock.calls).toEqual([[false]])
  expect(screen.getByText('Done')).toBeVisible()
})

const touch = {} as GestureResponderEvent
const motion = (dx: number, dy = 0, vx = 0) => ({ dx, dy, vx }) as PanResponderGestureState

test.each([
  ['start', false, -1], ['end', false, 1], ['start', true, 1], ['end', true, -1],
] as const)('drawer on %s with RTL=%s claims unhandled touches and dismisses only on a closing drag', async (side, rtl, sign) => {
  const create = jest.spyOn(PanResponder, 'create')
  const previous = I18nManager.isRTL
  const change = jest.fn()
  try {
    I18nManager.isRTL = rtl
    await render(<Drawer side={side} width={240} open onOpenChange={change}><Text>Trips</Text></Drawer>)
    const pan = create.mock.calls.at(-1)![0]
    expect(pan.onStartShouldSetPanResponder?.(touch, motion(0))).toBe(true)
    expect(pan.onMoveShouldSetPanResponder?.(touch, motion(-sign * 50))).toBe(false)
    expect(pan.onMoveShouldSetPanResponder?.(touch, motion(sign * 50))).toBe(true)
    expect(pan.onShouldBlockNativeResponder?.(touch, motion(0))).toBe(false)

    const drag = (state: PanResponderGestureState) => act(() => {
      pan.onPanResponderMove?.(touch, state)
      pan.onPanResponderRelease?.(touch, state)
    })
    await drag(motion(0))
    await drag(motion(sign * 120, 230))
    await drag(motion(sign * 50))
    await act(() => {
      pan.onPanResponderMove?.(touch, motion(sign * 180))
      pan.onPanResponderTerminate?.(touch, motion(sign * 180))
    })
    expect(change).not.toHaveBeenCalled()
    await drag(motion(sign * 100))
    await drag(motion(sign * 18, 0, sign * 0.9))
    expect(change.mock.calls).toEqual([[false], [false]])
    expect(screen.getByText('Trips')).toBeVisible()
  } finally {
    I18nManager.isRTL = previous
    create.mockRestore()
  }
})

test.each([{ dismissible: false }, { swipeToClose: false }])('drawer leaves touches alone with %j', async (options) => {
  const create = jest.spyOn(PanResponder, 'create')
  const change = jest.fn()
  try {
    await render(<Drawer {...options} open onOpenChange={change}><Text>Trips</Text></Drawer>)
    const pan = create.mock.calls.at(-1)![0]
    expect(pan.onStartShouldSetPanResponder?.(touch, motion(0))).toBe(false)
    expect(pan.onMoveShouldSetPanResponder?.(touch, motion(-150))).toBe(false)
    expect(change).not.toHaveBeenCalled()
  } finally {
    create.mockRestore()
  }
})
