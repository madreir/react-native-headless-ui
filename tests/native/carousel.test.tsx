import { createRef } from 'react'
import { AccessibilityInfo, Text, type FlatList } from 'react-native'
import { act, fireEvent, render, screen } from '@testing-library/react-native'
import { Carousel, type CarouselHandle } from '@madreir/react-native-headless-ui/carousel'

afterEach(() => { jest.useRealTimers(); jest.restoreAllMocks() })

const ref = createRef<CarouselHandle>()
const sample = (items: string[], change: (index: number) => void, loop = true) => (
  <Carousel testID="pages" ref={ref} data={items} loop={loop} accessibilityLabel="Slides" onIndexChange={change}
    renderItem={({ item }) => <Text>{item}</Text>}
    renderPagination={({ index, count }) => <Text>{count ? (index + 1) + ' of ' + count : 'Empty'}</Text>} />
)
const layout = () => fireEvent.layout(screen.getByTestId('pages'), { width: 320, height: 140 })

test('imperative and accessibility navigation agree at the ends of a loop', async () => {
  const change = jest.fn()
  await render(sample(['A', 'B', 'C'], change))
  await layout()
  await act(() => ref.current?.previous(false))
  expect(screen.getByText('3 of 3')).toBeVisible()
  await fireEvent(screen.getByLabelText('Slides'), 'accessibilityAction', { nativeEvent: { actionName: 'increment' } })
  expect(screen.getByText('1 of 3')).toBeVisible()
  expect(change.mock.calls).toEqual([[2], [0]])
})

test('an earlier animated scroll cannot overwrite a later immediate jump', async () => {
  jest.useFakeTimers()
  const change = jest.fn()
  await render(sample(['A', 'B', 'C'], change))
  await layout()
  await act(() => ref.current?.next())
  await act(() => ref.current?.scrollToIndex(2, false))
  await act(() => jest.advanceTimersByTime(800))
  expect(screen.getByText('3 of 3')).toBeVisible()
  expect(change.mock.calls).toEqual([[1], [2]])
})

test('the delayed scroll completion is cancelled when replacing or emptying the data', async () => {
  jest.useFakeTimers()
  const change = jest.fn()
  await render(sample(['A', 'B', 'C'], change, false))
  await layout()
  await act(() => ref.current?.scrollToIndex(100))
  await screen.rerender(sample(['A'], change, false))
  expect(screen.getByText('1 of 1')).toBeVisible()
  await screen.rerender(sample([], change, false))
  await act(() => jest.advanceTimersByTime(800))
  await act(() => ref.current?.next())
  expect(screen.getByText('Empty')).toBeVisible()
  expect(change.mock.calls).toEqual([[2], [0]])
})

test('autoplay waits for measurement, wraps and responds to the system motion setting', async () => {
  jest.useFakeTimers()
  jest.mocked(AccessibilityInfo.isReduceMotionEnabled).mockResolvedValueOnce(true)
  const listeners = jest.mocked(AccessibilityInfo.addEventListener).mockClear()
  const change = jest.fn()
  await render(
    <Carousel testID="pages" data={['A', 'B']} autoPlayInterval={500} onIndexChange={change}
      renderItem={({ item }) => <Text>{item}</Text>} />,
  )
  const motion = listeners.mock.calls.find(([key]) => key === 'reduceMotionChanged')?.[1] as (value: boolean) => void
  await act(() => jest.advanceTimersByTime(600))
  await layout()
  await act(() => jest.advanceTimersByTime(600))
  expect(change).not.toHaveBeenCalled()
  await act(() => motion(false))
  await act(() => jest.advanceTimersByTime(499))
  expect(change).not.toHaveBeenCalled()
  await act(() => jest.advanceTimersByTime(1))
  await act(() => jest.advanceTimersByTime(500))
  expect(change.mock.calls).toEqual([[1], [0]])
  await act(() => motion(true))
  await act(() => jest.advanceTimersByTime(2_000))
  expect(change).toHaveBeenCalledTimes(2)
})

test('dragging pauses autoplay and momentum takes precedence over the predicted stop', async () => {
  jest.useFakeTimers()
  const change = jest.fn()
  await render(
    <Carousel testID="pages" data={['A', 'B', 'C']} autoPlayInterval={500} onIndexChange={change}
      renderItem={({ item }) => <Text>{item}</Text>} />,
  )
  await layout()
  const event = (x: number) => ({
    nativeEvent: {
      contentOffset: { x, y: 0 }, layoutMeasurement: { width: 320, height: 140 },
      contentSize: { width: 960, height: 140 }, targetContentOffset: { x: 320, y: 0 },
    },
  })
  // Scroll events are dispatched on the scroll view and do not bubble.
  let scroller = screen.getByText('A')
  while (scroller.parent && !scroller.props.onScrollBeginDrag) scroller = scroller.parent
  await fireEvent(scroller, 'scrollBeginDrag', event(0))
  await act(() => jest.advanceTimersByTime(900))
  await fireEvent(scroller, 'scrollEndDrag', event(245))
  await fireEvent(scroller, 'momentumScrollBegin', event(250))
  await act(() => jest.advanceTimersByTime(220))
  expect(change).not.toHaveBeenCalled()
  await fireEvent(scroller, 'momentumScrollEnd', event(639))
  expect(change.mock.calls).toEqual([[2]])
  await act(() => jest.advanceTimersByTime(500))
  expect(change.mock.calls).toEqual([[2], [0]])
})

test('custom card widths include the gap and a forwarded scroll ref is released on unmount', async () => {
  const list = createRef<FlatList<string>>()
  const change = jest.fn()
  await render(
    <Carousel testID="pages" ref={ref} scrollRef={list} data={['A', 'B', 'C']} itemWidth={140}
      gap={10} keyExtractor={(item) => item} onIndexChange={change}
      renderItem={({ item }) => <Text>{item}</Text>} />,
  )
  await layout()
  const scroll = jest.spyOn(list.current!, 'scrollToOffset')
  await act(() => ref.current?.scrollToIndex(NaN))
  expect(change).not.toHaveBeenCalled()
  await act(() => ref.current?.scrollToIndex(2, false))
  expect(scroll).toHaveBeenCalledWith({ offset: 300, animated: false })
  await fireEvent.layout(screen.getByTestId('pages'), { width: 100, height: 140 })
  expect(scroll).toHaveBeenLastCalledWith({ offset: 220, animated: false })
  expect(change.mock.calls).toEqual([[2]])
  await screen.unmount()
  expect(list.current).toBeNull()
})
