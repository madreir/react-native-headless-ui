import { I18nManager, Text, View } from 'react-native'
import { act, fireEvent, render, renderHook, screen } from '@testing-library/react-native'
import { Gesture, GestureDetector, State } from 'react-native-gesture-handler'
import { fireGestureHandler } from 'react-native-gesture-handler/jest-utils'
import { useSharedValue } from 'react-native-reanimated'
import { RangeSlider, type RangeValue } from '@madreir/react-native-headless-ui/range-slider'
import { useDragToSnap } from '@madreir/react-native-headless-ui/drag-to-snap'
import {
  BottomSheet, BottomSheetBackdrop, BottomSheetFlatList, BottomSheetScrollView, BottomSheetSectionList,
} from '@madreir/react-native-headless-ui/bottom-sheet'
import { ZoomView } from '@madreir/react-native-headless-ui/zoom-view'
import { ReorderableList } from '@madreir/react-native-headless-ui/reorderable-list'
import { SplitView } from '@madreir/react-native-headless-ui/split-view'
import { Slider } from '@madreir/react-native-headless-ui/slider'

jest.mock('react-native-worklets', () => require('react-native-worklets/src/mock'))
jest.mock('react-native-reanimated', () => {
  const { useState } = require('react') as typeof import('react')
  const mock = require('react-native-reanimated/mock')
  // Reanimated keeps each shared value alive across React renders.
  return {
    ...mock,
    useSharedValue: (initial: unknown) => useState(() => mock.useSharedValue(initial))[0],
    useAnimatedScrollHandler: (handlers: { onScroll: (event: unknown) => void }) =>
      (event: { nativeEvent: unknown }) => handlers.onScroll(event.nativeEvent),
  }
})

const originalRTL = I18nManager.isRTL
afterEach(() => {
  I18nManager.isRTL = originalRTL
  jest.restoreAllMocks()
})

// Capture the handlers that the detector registered. Firing RNGH events
// exercises start, update, completion and cancellation without adding a test
// identifier to the public control or invoking its React props directly.
function gestures() {
  const pans = jest.spyOn(Gesture, 'Pan')
  const taps = jest.spyOn(Gesture, 'Tap')
  const pinches = jest.spyOn(Gesture, 'Pinch')
  function handler<T>(calls: jest.MockResult<T>[], index = -1): T {
    const entry = calls.at(index)
    if (entry?.type !== 'return') throw new Error('Missing gesture registration')
    return entry.value
  }
  return {
    pan: (index?: number) => handler(pans.mock.results, index),
    tap: () => handler(taps.mock.results),
    pinch: () => handler(pinches.mock.results),
  }
}

async function measure() {
  await fireEvent.layout(screen.getByTestId('track'), { width: 200, height: 44 })
}

test.each([false, true])('a controlled slider restores its value on cancel and on a rejected drag (RTL %s)', async (rtl) => {
  I18nManager.isRTL = rtl
  const get = gestures()
  const changed = jest.fn()
  const { result } = await renderHook(() => useSharedValue(0))
  const position = result.current
  await render(<Slider testID="track" animatedPosition={position} value={10} step={3} max={10} onValueChange={changed} />)
  await measure()
  const x = rtl ? 140 : 60
  expect(position.get()).toBe(1)
  await act(() => fireGestureHandler(get.pan(), [
    { state: State.ACTIVE, x: 100 }, { x }, { state: State.CANCELLED, x },
  ]))
  expect(changed).not.toHaveBeenCalled()
  expect(position.get()).toBe(1)
  await act(() => fireGestureHandler(get.pan(), [
    { state: State.ACTIVE, x: 100 }, { x }, { state: State.END, x },
  ]))
  expect(changed.mock.calls).toEqual([[3]])
  expect(position.get()).toBe(1)
})

test.each([false, true])('a slider tap reaches the short final step and disabled tracks ignore taps (RTL %s)', async (rtl) => {
  I18nManager.isRTL = rtl
  const get = gestures()
  const changed = jest.fn()
  const view = (disabled: boolean) => (
    <Slider testID="track" disabled={disabled} step={3} max={10} onValueChange={changed} />
  )
  await render(view(false))
  await measure()
  await act(() => fireGestureHandler(get.tap(), [{ x: rtl ? 4 : 196 }]))
  expect(changed.mock.calls).toEqual([[10]])
  expect(screen.getByTestId('track')).toHaveAccessibilityValue({ now: 10 })
  await screen.rerender(view(true))
  await measure()
  await act(() => fireGestureHandler(get.tap(), [{ x: 100 }]))
  expect(changed).toHaveBeenCalledTimes(1)
})

test.each([false, true])('drag direction separates coincident range thumbs (RTL %s)', async (rtl) => {
  I18nManager.isRTL = rtl
  const get = gestures()
  const changed = jest.fn()
  const { result } = await renderHook(() => useSharedValue<RangeValue>([0, 0]))
  const live = result.current
  await render(<RangeSlider testID="track" value={[50, 50]} animatedValue={live} onValueChange={changed} />)
  await measure()
  for (const sign of [-1, 1]) {
    const dx = (rtl ? -sign : sign) * 80
    await act(() => fireGestureHandler(get.pan(), [
      { state: State.ACTIVE, x: 100 + dx / 4, translationX: dx / 4 },
      { x: 100 + dx, translationX: dx },
      { state: State.END, x: 100 + dx, translationX: dx },
    ]))
    expect(live.get()).toEqual([50, 50])
  }
  expect(changed.mock.calls).toEqual([[[10, 50]], [[50, 90]]])
})

test('dragging a range thumb past the opposite thumb keeps a non-grid gap and rolls back cancellations', async () => {
  const get = gestures()
  const changed = jest.fn()
  const { result } = await renderHook(() => useSharedValue<RangeValue>([0, 0]))
  const live = result.current
  await render(<RangeSlider testID="track" defaultValue={[20, 80]} minDistance={15} step={10}
    onValueChange={changed} animatedValue={live} />)
  await measure()
  const drag = [
    { state: State.ACTIVE, x: 51, translationX: 11 },
    { x: 201, translationX: 161 },
  ]
  await act(() => fireGestureHandler(get.pan(), [...drag, { state: State.CANCELLED, x: 201 }]))
  expect(changed).not.toHaveBeenCalled()
  expect(live.get()).toEqual([20, 80])
  await act(() => fireGestureHandler(get.pan(), [...drag, { state: State.END, x: 201 }]))
  expect(live.get()).toEqual([60, 80])
  expect(changed.mock.calls).toEqual([[[60, 80]]])
  expect(screen.getByLabelText('Minimum')).toHaveAccessibilityValue({ now: 60 })
})

test('a range tap moves the nearest thumb and is ignored until layout', async () => {
  const get = gestures()
  const changed = jest.fn()
  await render(<RangeSlider testID="track" defaultValue={[10, 90]} onValueChange={changed} />)
  await act(() => fireGestureHandler(get.tap(), [{ x: 130 }]))
  expect(changed).not.toHaveBeenCalled()
  await measure()
  await act(() => fireGestureHandler(get.tap(), [{ x: 130 }]))
  expect(changed.mock.calls).toEqual([[[10, 65]]])
  expect(screen.getByLabelText('Maximum')).toHaveAccessibilityValue({ now: 65 })
})

test.each([
  { vertical: false, rtl: false, expected: 0.75 },
  { vertical: false, rtl: true, expected: 0.2 },
  { vertical: true, rtl: true, expected: 0.65 },
])('a split pane handles a cancelled drag and clamps the correct axis (%j)', async ({ vertical, rtl, expected }) => {
  I18nManager.isRTL = rtl
  const get = gestures()
  const changed = jest.fn()
  await render(<SplitView testID="split" vertical={vertical} handleSize={20}
    minFirst={20} minSecond={25} onValueChange={changed} first={<Text>A</Text>} second={<Text>B</Text>} />)
  await fireEvent.layout(screen.getByTestId('split'), { width: 120, height: 120 })
  const drag = [
    { state: State.ACTIVE, translationX: 0, translationY: 0 },
    { translationX: 150, translationY: 15 },
  ]
  await act(() => fireGestureHandler(get.pan(), [...drag, { state: State.CANCELLED }]))
  expect(changed).not.toHaveBeenCalled()
  await act(() => fireGestureHandler(get.pan(), [...drag, { state: State.END }]))
  expect(changed.mock.calls).toEqual([[expected]])
  expect(screen.getByLabelText('Resize panes')).toHaveAccessibilityValue({ now: Math.round(expected * 100) })
})

test('a held row follows window coordinates when the platform resets translation and cancels without a move', async () => {
  const get = gestures()
  const items = ['Tokyo', 'Kyoto', 'Hakone']
  const changed = jest.fn()
  await render(<ReorderableList defaultData={items} keyExtractor={String} itemLabel={String} itemHeight={56}
    renderItem={(item) => <Text>{item}</Text>} onReorder={changed} />)
  const first = get.pan(0)
  const drag = [
    { state: State.BEGAN, absoluteY: 200, translationY: 0 },
    { state: State.ACTIVE, absoluteY: 250, translationY: 0 },
    { absoluteY: 310, translationY: 60 },
  ]
  await act(() => fireGestureHandler(first, [...drag, { state: State.CANCELLED, absoluteY: 311 }]))
  expect(changed).not.toHaveBeenCalled()
  await act(() => fireGestureHandler(first, [...drag, { state: State.END, absoluteY: 311, translationY: 61 }]))
  expect(changed.mock.calls).toEqual([[['Kyoto', 'Hakone', 'Tokyo'], { from: 0, to: 2 }]])
  expect(screen.getByLabelText('Tokyo')).toHaveAccessibilityValue({ now: 3 })
  expect(items[0]).toBe('Tokyo')
})

test('two fingers respect the scale limit and a double tap resets it without a second change on pan', async () => {
  const get = gestures()
  const changed = jest.fn()
  await render(<ZoomView testID="image" accessibilityLabel="Map" maxScale={3} onScaleChange={changed}>
    <Text>Map of Tokyo</Text>
  </ZoomView>)
  await fireEvent.layout(screen.getByTestId('image'), { width: 200, height: 140 })
  await act(() => fireGestureHandler(get.pinch(), [
    { state: State.ACTIVE, scale: 1, focalX: 70, focalY: 35 },
    { scale: 6, focalX: 110, focalY: 95 },
    { state: State.END, scale: 6, focalX: 110, focalY: 95 },
  ]))
  expect(screen.getByLabelText('Map')).toHaveAccessibilityValue({ text: '300%' })
  await act(() => fireGestureHandler(get.pan(), [
    { state: State.ACTIVE, translationX: 0, translationY: 0 },
    { translationX: 10, translationY: 20 },
    { state: State.END, translationX: 10, translationY: 20 },
  ]))
  expect(changed.mock.calls).toEqual([[3]])
  await act(() => fireGestureHandler(get.tap(), [{ x: 70, y: 35 }]))
  expect(changed.mock.calls).toEqual([[3], [1]])
  expect(screen.getByLabelText('Map')).toHaveAccessibilityValue({ text: '100%' })
})

test.each(['x', 'y'] as const)('a snap on the %s axis projects only the matching velocity', async (axis) => {
  const get = gestures()
  const onSnap = jest.fn()
  function Stops() {
    const { gesture } = useDragToSnap({ axis, points: [0, 100, 200], initialPoint: 100, onSnap })
    return <GestureDetector gesture={gesture}><View /></GestureDetector>
  }
  await render(<Stops />)
  await act(() => fireGestureHandler(get.pan(), [
    { state: State.ACTIVE, translationX: 0, translationY: 0 },
    { translationX: 20, translationY: -20 },
    { state: State.END, translationX: 20, translationY: -20, velocityX: 200, velocityY: -200 },
  ]))
  expect(onSnap.mock.calls).toEqual([[axis === 'x' ? 200 : 0]])
})

test.each([
  { behavior: 'collapse', index: 0, position: 480 },
  { behavior: 1, index: 1, position: 300 },
  { behavior: 'close', index: -1, position: 600 },
] as const)('backdrop behavior $behavior settles at the requested snap point', async ({ behavior, index, position }) => {
  const press = jest.fn()
  const change = jest.fn()
  const close = jest.fn()
  await render(
    <BottomSheet index={2} containerHeight={600} snapPoints={[120, '50%', 450]}
      enableDynamicSizing={false} animateOnMount={false} animationConfigs={{ duration: 0 }}
      onChange={change} onClose={close}
      backdropComponent={(props) => <BottomSheetBackdrop {...props} onPress={press} pressBehavior={behavior} />}>
      <Text>Tickets</Text>
    </BottomSheet>,
  )
  expect(change.mock.calls).toEqual([[2, 150]])
  await fireEvent.press(screen.getByLabelText('Dismiss'))
  expect(press).toHaveBeenCalledTimes(1)
  expect(change.mock.calls).toEqual([[2, 150], [index, position]])
  expect(close).toHaveBeenCalledTimes(behavior === 'close' ? 1 : 0)
})

test('a sheet enables its native scroll view at full height and returns a downward drag to the sheet', async () => {
  const get = gestures()
  const changed = jest.fn()
  const close = jest.fn()
  const size = jest.fn()
  const scroll = jest.fn()
  await render(
    <BottomSheet containerHeight={600} snapPoints={[200, 500]} animateOnMount={false}
      enableDynamicSizing={false} enablePanDownToClose onChange={changed} onClose={close}>
      <BottomSheetScrollView testID="stops" onContentSizeChange={size} onScroll={scroll}>
        <Text>Kyoto</Text>
      </BottomSheetScrollView>
    </BottomSheet>,
  )
  const list = () => screen.getByTestId('stops')
  expect(changed.mock.calls).toEqual([[0, 400]])
  expect(list().props.scrollEnabled).toBe(false)
  const drag = (distance: number) => act(() => fireGestureHandler(get.pan(-2), [
    { state: State.ACTIVE, translationY: 0 },
    { translationY: distance },
    { state: State.END, translationY: distance, velocityY: 0 },
  ]))
  await drag(-320)
  expect(list().props.scrollEnabled).toBe(true)
  await fireEvent(list(), 'contentSizeChange', 320, 900)
  expect(size).toHaveBeenCalledWith(320, 900)
  await fireEvent.scroll(list(), { nativeEvent: { contentOffset: { x: 0, y: 30 } } })
  expect(scroll.mock.calls[0][0].nativeEvent.contentOffset.y).toBe(30)
  await drag(305)
  expect(list().props.scrollEnabled).toBe(false)
  await drag(210)
  expect(changed.mock.calls).toEqual([[0, 400], [1, 100], [0, 400], [-1, 600]])
  expect(close).toHaveBeenCalledTimes(1)
  expect(screen.queryByText('Kyoto')).toBeNull()
})

test.each(['flat', 'section'] as const)('a %s list reports content size and respects an explicit scroll lock', async (kind) => {
  const size = jest.fn()
  const options = { testID: 'list', scrollEnabled: false, onContentSizeChange: size, keyExtractor: String }
  const data = ['Morning', 'Noon']
  await render(
    <BottomSheet containerHeight={600} snapPoints={[540]} animateOnMount={false} enableDynamicSizing={false}>
      {kind === 'flat' ? (
        <BottomSheetFlatList {...options} data={data} renderItem={({ item }) => <Text>{item}</Text>} />
      ) : (
        <BottomSheetSectionList {...options} sections={[{ key: 'day', data }]}
          renderItem={({ item }) => <Text>{item}</Text>} />
      )}
    </BottomSheet>,
  )
  expect(screen.getByText('Noon')).toBeVisible()
  const list = screen.getByTestId('list')
  expect(list.props.scrollEnabled).toBe(false)
  await fireEvent(list, 'contentSizeChange', 300, 240)
  expect(size).toHaveBeenCalledWith(300, 240)
})
