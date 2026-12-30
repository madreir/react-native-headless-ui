import { createRef } from 'react'
import { Text } from 'react-native'
import type { useAnimatedStyle } from 'react-native-reanimated'
import { act, fireEvent, render, renderHook, screen } from '@testing-library/react-native'
import { useDragToSnap } from '@madreir/react-native-headless-ui/drag-to-snap'
import { RangeSlider } from '@madreir/react-native-headless-ui/range-slider'
import { Slider } from '@madreir/react-native-headless-ui/slider'
import { Swipeable, type SwipeableMethods } from '@madreir/react-native-headless-ui/swipeable'
import { SplitView } from '@madreir/react-native-headless-ui/split-view'
import { ReorderableList } from '@madreir/react-native-headless-ui/reorderable-list'
import { ZoomView, type ZoomHandle } from '@madreir/react-native-headless-ui/zoom-view'
import { ImageViewer } from '@madreir/react-native-headless-ui/image-viewer'
import { CollapsibleHeader } from '@madreir/react-native-headless-ui/collapsible-header'
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from '@madreir/react-native-headless-ui/accordion'

jest.mock('react-native-worklets', () => require('react-native-worklets/src/mock'))
jest.mock('react-native-reanimated', () => require('react-native-reanimated/mock'))

const adjust = (name: string, actionName: string) =>
  fireEvent(screen.getByLabelText(name), 'accessibilityAction', { nativeEvent: { actionName } })

test('the swipeable entry forwards action slots, the imperative API and ref cleanup', async () => {
  const ref = createRef<SwipeableMethods>()
  const action = jest.fn(() => <Text>Archive</Text>)
  await render(<Swipeable ref={ref} renderRightActions={action}><Text>Invoice</Text></Swipeable>)
  expect(screen.getByText('Invoice')).toBeVisible()
  expect(action).toHaveBeenCalled()
  expect(ref.current).toMatchObject({
    close: expect.any(Function), openLeft: expect.any(Function), openRight: expect.any(Function), reset: expect.any(Function),
  })
  await act(() => ref.current?.reset())
  await screen.unmount()
  expect(ref.current).toBeNull()
})

test('snap ignores invalid requests and normalizes unordered or missing stops', async () => {
  const onSnap = jest.fn()
  const hook = await renderHook((points: number[]) => useDragToSnap({ points, initialPoint: 18, onSnap }),
    { initialProps: [20, 0, 0, NaN, 10] })
  type Translation = { transform: { translateX: number }[] | { translateY: number }[] }
  const style: ReturnType<typeof useAnimatedStyle<Translation>> = hook.result.current.animatedStyle
  expect(style).toBeDefined()
  expect(hook.result.current.position.get()).toBe(20)
  await act(() => hook.result.current.snapTo(7, false))
  expect(hook.result.current.position.get()).toBe(10)
  await act(() => hook.result.current.snapTo(NaN))
  await hook.rerender([])
  await act(() => hook.result.current.snapTo(14))
  expect(hook.result.current.position.get()).toBe(0)
  expect(onSnap.mock.calls).toEqual([[10]])
})

test('slider accessibility moves back from a truncated step', async () => {
  const change = jest.fn()
  await render(<Slider accessibilityLabel="Level" defaultValue={10} step={3} max={10} onValueChange={change} />)
  await adjust('Level', 'decrement')
  expect(change.mock.calls).toEqual([[9]])
})

test('range slider offers independent, bounded adjustable thumbs', async () => {
  const change = jest.fn()
  await render(<RangeSlider defaultValue={[3, 9]} step={3} max={10} minDistance={2} onValueChange={change} />)
  await adjust('Minimum', 'increment')
  await adjust('Maximum', 'decrement')
  await adjust('Maximum', 'increment')
  expect(change.mock.calls).toEqual([[[6, 9]], [[6, 10]]])
})

test('a small visual thumb keeps a centered 44-point adjustable target', async () => {
  await render(<RangeSlider thumbStyle={{ width: 10, height: 10 }} />)
  for (const name of ['Minimum', 'Maximum']) {
    expect(screen.getByLabelText(name)).toHaveStyle({ width: 44, height: 44, start: -22, alignItems: 'center' })
  }
})

test('splitter keeps both panes above their minimum and reports a fraction', async () => {
  const change = jest.fn()
  await render(<SplitView testID="split" first={<Text>A</Text>} second={<Text>B</Text>}
    handleSize={20} minFirst={20} minSecond={48} onValueChange={change} />)
  await fireEvent.layout(screen.getByTestId('split'), { width: 120, height: 100 })
  await adjust('Resize panes', 'increment')
  expect(change).toHaveBeenCalledWith(0.52)
})

test('reorderable exposes valid actions and emits immutable moves', async () => {
  const move = jest.fn()
  const items = ['A', 'B', 'C']
  await render(<ReorderableList defaultData={items} keyExtractor={String} itemLabel={String} itemHeight={40}
    renderItem={(item) => <Text>{item}</Text>} onReorder={move} />)
  await adjust('A', 'moveUp')
  await adjust('B', 'moveDown')
  expect(move.mock.calls).toEqual([[['A', 'C', 'B'], { from: 1, to: 2 }]])
  expect(items).toEqual(['A', 'B', 'C'])
})

test('zoom handle clamps requested scale, resets and responds to accessibility actions', async () => {
  const ref = createRef<ZoomHandle>()
  const change = jest.fn()
  await render(<ZoomView accessibilityLabel="Map" ref={ref} maxScale={3} onScaleChange={change}><Text>Map</Text></ZoomView>)
  await act(() => ref.current?.zoomTo(8))
  await adjust('Map', 'decrement')
  await act(() => ref.current?.reset())
  expect(change.mock.calls).toEqual([[3], [2.5], [1]])
})

test('viewer stops at the last page, resets the zoom for a new page and closes when emptied', async () => {
  const open = jest.fn()
  const change = jest.fn()
  const images = [{ id: 'a', label: 'Cloud' }, { id: 'b', label: 'Sea' }]
  await render(<ImageViewer defaultOpen onOpenChange={open} images={images} onIndexChange={change}
    renderImage={(item) => <Text>{item.label}</Text>} />)
  await adjust('Cloud', 'increment')
  await fireEvent.press(screen.getByText('Next'))
  await fireEvent.press(screen.getByText('Next'))
  expect(change.mock.calls).toEqual([[1]])
  expect(screen.getByLabelText('Sea')).toHaveAccessibilityValue({ text: '100%' })
  await screen.rerender(<ImageViewer images={[]} onOpenChange={open} />)
  expect(open).toHaveBeenCalledWith(false)
})

test('collapsible header forwards scroll events to the caller', async () => {
  const scroll = jest.fn()
  await render(
    <CollapsibleHeader testID="scroll" height={150} collapsedHeight={56} onScroll={scroll}
      renderHeader={() => <Text>Title</Text>}><Text>Page</Text></CollapsibleHeader>,
  )
  await fireEvent.scroll(screen.getByTestId('scroll'), { contentOffset: { x: 0, y: 120 } })
  expect(scroll).toHaveBeenCalled()
  expect(screen.getByText('Title')).toBeVisible()
})

test('accordion content is inaccessible while closed and respects non-collapsible mode', async () => {
  await render(
    <Accordion collapsible={false}>
      <AccordionItem value="a">
        <AccordionTrigger><Text>Heading</Text></AccordionTrigger>
        <AccordionContent><Text>Body</Text></AccordionContent>
      </AccordionItem>
    </Accordion>,
  )
  expect(screen.queryByText('Body')).toBeNull()
  await fireEvent.press(screen.getByText('Heading'))
  await fireEvent.press(screen.getByText('Heading'))
  expect(screen.getByText('Body')).toBeVisible()
})
