import { createRef } from 'react'
import { Text } from 'react-native'
import { act, fireEvent, render, screen } from '@testing-library/react-native'
import { ActionSheet } from '@madreir/react-native-headless-ui/action-sheet'
import {
  BottomSheetModal, BottomSheetModalProvider, BottomSheetView, useBottomSheetModal,
  type BottomSheetModalMethods,
} from '@madreir/react-native-headless-ui/bottom-sheet'

jest.mock('react-native-worklets', () => require('react-native-worklets/src/mock'))
jest.mock('react-native-reanimated', () => require('react-native-reanimated/mock'))

test('a modal only mounts its sheet once presented and supplies fresh caller data', async () => {
  const ref = createRef<BottomSheetModalMethods<string>>()
  await render(
    <BottomSheetModal ref={ref} containerHeight={680} snapPoints={[300]} animateOnMount={false}>
      {({ data }) => <BottomSheetView><Text>{data ?? 'Empty'}</Text></BottomSheetView>}
    </BottomSheetModal>,
  )
  expect(screen.queryByText('Empty', { includeHiddenElements: true })).toBeNull()
  await act(() => ref.current?.present('Kyoto'))
  expect(screen.getByText('Kyoto', { includeHiddenElements: true })).toBeOnTheScreen()
  await act(() => ref.current?.present('Tokyo'))
  expect(screen.getByText('Tokyo', { includeHiddenElements: true })).toBeOnTheScreen()
})

test('a closing animation cannot dismiss the next presentation', async () => {
  const ref = createRef<BottomSheetModalMethods<string>>()
  const onDismiss = jest.fn()
  await render(
    <BottomSheetModal ref={ref} containerHeight={680} snapPoints={[300]} animateOnMount={false} onDismiss={onDismiss}>
      {({ data }) => <BottomSheetView><Text>{data}</Text></BottomSheetView>}
    </BottomSheetModal>,
  )
  await act(() => ref.current?.present('First'))
  await act(() => {
    ref.current?.dismiss()
    ref.current?.present('Second')
  })
  expect(onDismiss).not.toHaveBeenCalled()
  expect(screen.getByText('Second', { includeHiddenElements: true })).toBeOnTheScreen()
  await act(() => ref.current?.dismiss())
  expect(onDismiss).toHaveBeenCalledTimes(1)
  expect(screen.queryByText('Second', { includeHiddenElements: true })).toBeNull()
})

test('a provider dismisses the latest sheet, a named sheet, or all remaining sheets', async () => {
  const first = createRef<BottomSheetModalMethods>()
  const second = createRef<BottomSheetModalMethods>()
  const closed = jest.fn()
  function Controls() {
    const sheets = useBottomSheetModal()
    return (
      <>
        <Text onPress={() => sheets.dismiss()}>Latest</Text>
        <Text onPress={() => sheets.dismiss('first')}>First</Text>
        <Text onPress={sheets.dismissAll}>All</Text>
      </>
    )
  }
  const config = { containerHeight: 680, snapPoints: [200], animateOnMount: false }
  await render(
    <BottomSheetModalProvider>
      <Controls />
      <BottomSheetModal {...config} name="first" ref={first} onDismiss={() => closed('first')}>
        <BottomSheetView><Text>Original</Text></BottomSheetView>
      </BottomSheetModal>
      <BottomSheetModal {...config} name="second" ref={second} onDismiss={() => closed('second')}>
        <BottomSheetView><Text>Details</Text></BottomSheetView>
      </BottomSheetModal>
    </BottomSheetModalProvider>,
  )
  const press = (label: string) => fireEvent.press(screen.getByText(label, { includeHiddenElements: true }))
  await press('Latest')
  expect(closed).not.toHaveBeenCalled()
  await act(() => first.current?.present())
  await act(() => second.current?.present())
  await press('Latest')
  expect(closed.mock.calls).toEqual([['second']])
  await act(() => second.current?.present())
  await press('First')
  await press('First')
  expect(closed.mock.calls).toEqual([['second'], ['first']])
  await act(() => first.current?.present())
  await press('All')
  await press('Latest')
  expect(closed.mock.calls).toEqual([['second'], ['first'], ['second'], ['first']])
})

test('modal controls forward snap positions and a retained sheet can be shown again', async () => {
  const ref = createRef<BottomSheetModalMethods<string>>()
  const change = jest.fn()
  const dismiss = jest.fn()
  await render(
    <BottomSheetModal ref={ref} containerHeight={600} snapPoints={[120, '50%', 450]}
      enableDynamicSizing={false} animateOnMount={false} enableDismissOnClose={false}
      onChange={change} onDismiss={dismiss}>
      {({ data }) => <BottomSheetView><Text>{data}</Text></BottomSheetView>}
    </BottomSheetModal>,
  )
  await act(() => ref.current?.present('One'))
  await act(() => ref.current?.expand())
  expect(change).toHaveBeenLastCalledWith(2, 150)
  await act(() => ref.current?.snapToIndex(1))
  expect(change).toHaveBeenLastCalledWith(1, 300)
  await act(() => ref.current?.collapse())
  expect(change).toHaveBeenLastCalledWith(0, 480)
  await act(() => ref.current?.snapToPosition('75%'))
  expect(change).toHaveBeenLastCalledWith(2, 150)
  await act(() => ref.current?.close())
  expect(change).toHaveBeenLastCalledWith(-1, 600)
  expect(dismiss).not.toHaveBeenCalled()
  await act(() => ref.current?.present('Two'))
  expect(screen.getByText('Two', { includeHiddenElements: true })).toBeOnTheScreen()
  await act(() => ref.current?.forceClose())
  expect(dismiss).not.toHaveBeenCalled()
  await act(() => ref.current?.dismiss())
  expect(dismiss).toHaveBeenCalledTimes(1)
  expect(screen.queryByText('Two', { includeHiddenElements: true })).toBeNull()
})

test('an action sheet keeps a failed action available for retry and locks competitors', async () => {
  let reject!: (error: Error) => void
  const onSelect = jest.fn().mockImplementationOnce(() => new Promise((_, no) => { reject = no }))
  const other = jest.fn()
  const onError = jest.fn()
  const change = jest.fn()
  const actions = [{ id: 'save', label: 'Save', onSelect }, { id: 'next', label: 'Next', onSelect: other }]
  await render(<ActionSheet actions={actions} defaultOpen onActionError={onError} onOpenChange={change}
    sheetProps={{ containerHeight: 680, snapPoints: [300], animateOnMount: false }} />)
  const button = (label: string) => screen.getByLabelText(label, { includeHiddenElements: true })
  await fireEvent.press(button('Save'))
  await fireEvent.press(button('Next'))
  expect(other).not.toHaveBeenCalled()
  expect(button('Save')).toBeBusy()
  const error = new Error('Try again')
  await act(async () => reject(error))
  expect(onError).toHaveBeenCalledWith(error, actions[0])
  expect(change).not.toHaveBeenCalled()
  await fireEvent.press(button('Save'))
  expect(onSelect).toHaveBeenCalledTimes(2)
  expect(change.mock.calls).toEqual([[false]])
})

test('completion from a closed action sheet cannot affect a new presentation', async () => {
  let resolve!: () => void
  const onSelect = () => new Promise<void>((done) => { resolve = done })
  const onOpenChange = jest.fn()
  const sheet = (open: boolean) => <ActionSheet open={open} onOpenChange={onOpenChange}
    actions={[{ id: 'save', label: 'Save', onSelect }]} sheetProps={{ containerHeight: 680, snapPoints: [300], animateOnMount: false }} />
  await render(sheet(true))
  await fireEvent.press(screen.getByLabelText('Save', { includeHiddenElements: true }))
  await screen.rerender(sheet(false))
  await screen.rerender(sheet(true))
  await act(async () => resolve())
  expect(onOpenChange).not.toHaveBeenCalled()
  expect(screen.getByLabelText('Save', { includeHiddenElements: true })).toBeEnabled()
})

test('removing a pending action unlocks the sheet and ignores its late completion', async () => {
  const change = jest.fn()
  let release!: () => void
  const upload = { id: 'upload', label: 'Upload', onSelect: () => new Promise<void>((done) => { release = done }) }
  const cancel = { id: 'cancel', label: 'Cancel order', onSelect: jest.fn() }
  const sheet = (canUpload: boolean) => (
    <ActionSheet open onOpenChange={change} cancelLabel="Keep order"
      actions={canUpload ? [upload, cancel] : [cancel]}
      sheetProps={{ containerHeight: 680, snapPoints: [300], animateOnMount: false }} />
  )
  const button = (label: string) => screen.getByLabelText(label, { includeHiddenElements: true })
  const warn = jest.spyOn(console, 'error')
  try {
    await render(sheet(true))
    await fireEvent.press(button('Upload'))
    expect(button('Cancel order')).toBeDisabled()
    await screen.rerender(sheet(false))
    expect(button('Cancel order')).toBeEnabled()
    await act(async () => release())
    expect(change).not.toHaveBeenCalled()
    await fireEvent.press(button('Keep order'))
    expect(cancel.onSelect).not.toHaveBeenCalled()
    expect(change.mock.calls).toEqual([[false]])
    expect(warn).not.toHaveBeenCalled()
  } finally {
    warn.mockRestore()
  }
})
