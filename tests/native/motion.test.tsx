import { ReanimatedDrawer } from '@madreir/react-native-headless-ui/reanimated/drawer'
import { Animated, Text } from 'react-native'
import type { LayoutChangeEvent } from 'react-native'
import { act, fireEvent, render, renderHook, screen } from '@testing-library/react-native'
import { useScrollOffset, useSharedValue, withTiming } from 'react-native-reanimated'
import { Tab, TabList, Tabs } from '@madreir/react-native-headless-ui/tabs'
import { PressFeedback } from '@madreir/react-native-headless-ui/press-feedback'
import { Collapse } from '@madreir/react-native-headless-ui/collapse'
import { Parallax } from '@madreir/react-native-headless-ui/parallax'
import { Presence } from '@madreir/react-native-headless-ui/presence'
import { useAnimatedState } from '@madreir/react-native-headless-ui/reanimated'
import { useScrollProgress } from '@madreir/react-native-headless-ui/scroll-progress'
import {
  ReanimatedCollapsibleHeader, type ReanimatedCollapsibleHeaderProps,
  ReanimatedParallax, ReanimatedPresence, ReanimatedTabIndicator, useReanimatedCarousel, useReanimatedScrollProgress,
} from '@madreir/react-native-headless-ui/reanimated/motion'

jest.mock('react-native-worklets', () => require('react-native-worklets/src/mock'))
jest.mock('react-native-reanimated', () => {
  const mock = require('react-native-reanimated/mock')
  // Keep the real worklet bodies callable and let each test advance time.
  // The upstream mock returns zero for every scroll and completes timing immediately.
  return {
    ...mock,
    useAnimatedRef: () => jest.fn(),
    useSharedValue: (value: unknown) => require('react').useRef(mock.useSharedValue(value)).current,
    useScrollOffset: jest.fn((_ref: unknown, offset: unknown) => offset),
    useAnimatedScrollHandler: (handler: unknown) => handler,
    useDerivedValue: (read: () => number) => ({ get: read }),
    withTiming: jest.fn((value: number) => value),
  }
})

test.each([true, false])('native scroll progress moves a parallax layer, clamps and resets on resize (horizontal %s)', async (horizontal) => {
  const { result } = await renderHook(() => useScrollProgress(horizontal))
  const layer = () => <Parallax testID="layer" progress={result.current.progress} distance={-40} horizontal={horizontal} />
  const layout = { x: 0, y: 0, width: 100, height: 200 }
  await act(() => {
    result.current.scrollProps.onLayout({ nativeEvent: { layout } } as LayoutChangeEvent)
    result.current.scrollProps.onContentSizeChange(300, 600)
  })
  const move = async (position: number, expected: number) => {
    await act(() => result.current.offset.setValue(position))
    await screen.rerender(layer())
    const translation = horizontal ? { translateX: expected } : { translateY: expected }
    expect(screen.getByTestId('layer')).toHaveStyle({ transform: [translation] })
  }
  await render(layer())
  await move(100, horizontal ? -20 : -10)
  await move(800, -40)
  await move(-10, 0)
  await act(() => result.current.scrollProps.onContentSizeChange(90, 150))
  await move(100, 0)
})

test('a zero-duration presence can be removed and mounted again', async () => {
  // The Jest native driver never runs the completion callback. Use RN's JS
  // timing driver here. The Maestro feedback flow exercises native timing.
  const timing = Animated.timing
  const clock = jest.spyOn(Animated, 'timing').mockImplementation((value, options) =>
    timing(value, { ...options, useNativeDriver: false }))
  const view = (visible: boolean) => <Presence visible={visible} duration={0} animateOnMount={false}>
    <Text>Connection restored</Text>
  </Presence>
  try {
    await render(view(false))
    expect(screen.queryByText('Connection restored', { includeHiddenElements: true })).toBeNull()
    await screen.rerender(view(true))
    expect(screen.getByText('Connection restored')).toBeVisible()
    await screen.rerender(view(false))
    expect(screen.queryByText('Connection restored', { includeHiddenElements: true })).toBeNull()
    await screen.rerender(view(true))
    expect(screen.getByText('Connection restored')).toBeVisible()
    expect(clock.mock.calls.map(([, options]) => options.toValue)).toEqual([1, 0, 1])
  } finally {
    clock.mockRestore()
  }
})

test('collapsing hides descendants from accessibility and reuses the latest measured height', async () => {
  const { result } = await renderHook(() => ({
    height: useSharedValue(0),
    animation: useAnimatedState({ open: false }),
  }))
  const { height, animation } = result.current
  const measured = jest.fn()
  const view = (open: boolean) => <Collapse open={open} animatedHeight={height} animation={animation} onContentLayout={measured}>
    <Text>Booking details</Text>
  </Collapse>
  await render(view(true))
  const content = screen.getByText('Booking details').parent
  if (!content) throw new Error('Missing layout container')
  const measure = (height: number) => fireEvent.layout(content, { x: 0, y: 0, width: 280, height })
  await measure(80)
  expect(height.get()).toBe(80)
  await measure(134)
  expect(height.get()).toBe(134)
  expect(measured).toHaveBeenCalledTimes(2)
  await screen.rerender(view(false))
  expect(animation.state.get().open).toBe(false)
  expect(height.get()).toBe(0)
  expect(screen.queryByText('Booking details')).toBeNull()
  expect(screen.getByText('Booking details', { includeHiddenElements: true })).toBeOnTheScreen()
  await screen.rerender(view(true))
  expect(animation.state.get().open).toBe(true)
  expect(height.get()).toBe(134)
})

test.each([true, false])('scroll progress uses the measured axis and clamps bounce (horizontal %s)', async (horizontal) => {
  const { result } = await renderHook(() => useReanimatedScrollProgress(horizontal))
  const { progress, scrollProps } = result.current
  const scroll = scrollProps.onScroll as unknown as (event: { contentOffset: { x: number; y: number } }) => void
  const position = (x: number, y: number) => scroll({ contentOffset: { x, y } })
  expect(progress.get()).toBe(0)
  scrollProps.onLayout({ nativeEvent: { layout: { width: 100, height: 200 } } } as LayoutChangeEvent)
  scrollProps.onContentSizeChange(300, 600)
  position(150, 100)
  expect(progress.get()).toBe(horizontal ? 0.75 : 0.25)
  position(-30, -10)
  expect(progress.get()).toBe(0)
  position(1000, 1000)
  expect(progress.get()).toBe(1)
  scrollProps.onContentSizeChange(80, 180)
  expect(progress.get()).toBe(0)
})

test('carousel progress falls back to the requested index before measurement, then wraps and clamps', async () => {
  const { result } = await renderHook(() => useReanimatedCarousel<string>(2))
  const { animation, progress, scrollRef } = result.current
  expect(progress.get()).toBe(2)
  const state = { index: 2, count: 4, interacting: false, loop: true, stride: 100 }
  animation.state.set(state)
  expect(progress.get()).toBe(2)
  const distance = jest.mocked(useScrollOffset).mock.calls.at(-1)?.[1]
  if (!distance) throw new Error('Carousel never subscribed to the shared offset')
  distance.set(450)
  expect(progress.get()).toBe(0.5)
  distance.set(-50)
  expect(progress.get()).toBe(3.5)
  animation.state.set({ ...state, loop: false })
  expect(progress.get()).toBe(0)
  distance.set(900)
  expect(progress.get()).toBe(3)
  await act(() => scrollRef(null))
  expect(progress.get()).toBe(2)
})

test('late exit completion cannot remove content after reopening', async () => {
  const clock = jest.mocked(withTiming)
  clock.mockClear()
  const view = (visible: boolean) => <ReanimatedPresence visible={visible} animateOnMount={false}>
    <Text>Travel pass</Text>
  </ReanimatedPresence>
  await render(view(true))
  await screen.rerender(view(false))
  const first = clock.mock.calls.at(-1)?.[2]
  expect(first).toBeDefined()
  expect(screen.queryByText('Travel pass')).toBeNull()
  expect(screen.getByText('Travel pass', { includeHiddenElements: true })).toBeOnTheScreen()
  await screen.rerender(view(true))
  await act(() => { first?.(true) })
  // The Jest host samples the shared opacity only on React renders.
  await screen.rerender(view(true))
  expect(screen.getByText('Travel pass')).toBeVisible()
  await screen.rerender(view(false))
  const last = clock.mock.calls.at(-1)?.[2]
  await act(() => { last?.(true) })
  expect(screen.queryByText('Travel pass', { includeHiddenElements: true })).toBeNull()
})

test('external indicator coordinates track selection and orientation changes', async () => {
  const { result } = await renderHook(() => ({ x: useSharedValue(0), width: useSharedValue(0) }))
  const { x, width } = result.current
  await render(<Tabs defaultValue="one"><TabList>
    <Tab value="one"><Text>A</Text></Tab>
    <Tab value="two"><Text>B</Text></Tab>
    <ReanimatedTabIndicator animatedWidth={width} animatedX={x} />
  </TabList></Tabs>)
  const frame = (name: string, x: number, width: number) =>
    fireEvent.layout(screen.getByRole('tab', { name }), { x, y: 0, width, height: 44 })
  await frame('A', 10, 100)
  await frame('B', 120, 80)
  expect([x.get(), width.get()]).toEqual([10, 100])
  await fireEvent.press(screen.getByText('B'))
  expect([x.get(), width.get()]).toEqual([120, 80])
  await frame('B', 200, 190)
  expect([x.get(), width.get()]).toEqual([200, 190])
})

test('parallax respects the requested axis, negative distance and overscroll', async () => {
  const { result } = await renderHook(() => useSharedValue(1.25))
  const progress = result.current
  await render(<ReanimatedParallax testID="layer" progress={progress} distance={-20} horizontal />)
  expect(screen.getByTestId('layer')).toHaveStyle({ transform: [{ translateX: -20 }] })
  progress.set(0.5)
  await screen.rerender(<ReanimatedParallax testID="layer" progress={progress} />)
  expect(screen.getByTestId('layer')).toHaveStyle({ transform: [{ translateY: 20 }] })
})

test('feedback passes through the native press lifecycle and press state', async () => {
  const pressIn = jest.fn()
  const pressOut = jest.fn()
  const press = jest.fn()
  await render(<PressFeedback onPressIn={pressIn} onPressOut={pressOut} onPress={press}>
    {({ disabled }) => <Text>{disabled ? 'Unavailable' : 'Save'}</Text>}
  </PressFeedback>)
  const button = screen.getByRole('button', { name: 'Save' })
  await fireEvent(button, 'pressIn')
  await fireEvent(button, 'pressOut')
  await fireEvent.press(button)
  for (const listener of [pressIn, pressOut, press]) expect(listener).toHaveBeenCalledTimes(1)
})

test('reanimated panel accepts owner decisions and ignores a stale exit callback', async () => {
  const change = jest.fn()
  const clock = jest.mocked(withTiming)
  const { result } = await renderHook(() => useSharedValue(0))
  const progress = result.current
  const panel = (open: boolean) => <ReanimatedDrawer open={open} progress={progress} onOpenChange={change}>
    {({ close }) => <Text onPress={close}>Dismiss panel</Text>}
  </ReanimatedDrawer>
  await render(panel(true))
  await fireEvent.press(screen.getByText('Dismiss panel'))
  expect(change.mock.calls).toEqual([[false]])
  expect(progress.get()).toBe(1)
  await screen.rerender(panel(false))
  const exit = clock.mock.calls.at(-1)?.[2]
  expect(exit).toBeDefined()
  expect(progress.get()).toBe(0)
  expect(screen.queryByText('Dismiss panel')).toBeNull()
  await screen.rerender(panel(true))
  await act(() => { exit?.(true) })
  expect(screen.getByText('Dismiss panel')).toBeOnTheScreen()
  await screen.rerender(panel(false))
  await act(() => { clock.mock.calls.at(-1)?.[2]?.(true) })
  expect(screen.queryByText('Dismiss panel', { includeHiddenElements: true })).toBeNull()
})

test('header progress follows the shared offset and clamps at both bounds', async () => {
  const header = jest.fn((_state: Parameters<ReanimatedCollapsibleHeaderProps['renderHeader']>[0]) => <Text>Travel</Text>)
  await render(<ReanimatedCollapsibleHeader height={120} collapsedHeight={20} renderHeader={header}>
    <Text>Train</Text>
  </ReanimatedCollapsibleHeader>)
  const { offset, progress } = header.mock.calls.at(-1)![0]
  for (const [position, expected] of [[-2, 0], [75, 0.75], [300, 1]]) {
    offset.set(position)
    expect(progress.get()).toBe(expected)
  }
})
