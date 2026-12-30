import { Text } from 'react-native'
import { act, fireEvent, render, screen } from '@testing-library/react-native'
import { DataTable } from '@madreir/react-native-headless-ui/data-table'
import { Pagination } from '@madreir/react-native-headless-ui/pagination'
import { Breadcrumb } from '@madreir/react-native-headless-ui/breadcrumb'
import { Tree } from '@madreir/react-native-headless-ui/tree'
import { Stepper } from '@madreir/react-native-headless-ui/stepper'
import { Pressable } from '@madreir/react-native-headless-ui/pressable'

test('table cycles three sort states and selection follows a row id across reordering', async () => {
  const change = jest.fn()
  const rows = [{ name: 'Amy', age: 30 }, { name: 'Ben', age: 22 }]
  await render(
    <DataTable
      rows={rows} keyExtractor={(row) => row.name} rowLabel={(row) => row.name}
      selectable="multiple" onSelectionChange={change}
      columns={[{ id: 'age', label: 'Age', compare: (a, b) => a.age - b.age, renderCell: (row) => <Text>{row.age}</Text> }]}
    />,
  )
  await fireEvent.press(screen.getByLabelText('Amy'))
  await fireEvent.press(screen.getByLabelText('Age'))
  expect(screen.getAllByRole('button')[1]).toHaveAccessibleName('Ben')
  expect(screen.getByLabelText('Amy')).toBeSelected()
  await fireEvent.press(screen.getByLabelText('Age'))
  expect(screen.getAllByRole('button')[1]).toHaveAccessibleName('Amy')
  await fireEvent.press(screen.getByLabelText('Age'))
  await fireEvent.press(screen.getByLabelText('Ben'))
  expect(change.mock.calls).toEqual([[['Amy']], [['Amy', 'Ben']]])
})

test('server-sorted table reports the next order and can display an empty result', async () => {
  const sort = jest.fn()
  await render(<DataTable rows={[]} keyExtractor={String} manualSort onSortChange={sort}
    columns={[{ id: 'rating', label: 'Rating', renderCell: () => null }]}
    renderEmpty={() => <Text>No rows</Text>} />)
  await fireEvent.press(screen.getByText('Rating'))
  expect(sort).toHaveBeenCalledWith({ column: 'rating', direction: 'asc' })
  expect(screen.getByText('No rows')).toBeVisible()
})

test('pagination cannot go below 1 or past the final page', async () => {
  const change = jest.fn()
  await render(<Pagination count={12} onPageChange={change} />)
  for (const label of ['Previous page', 'Next page', 'Page 12', 'Next page']) {
    await fireEvent.press(screen.getByLabelText(label))
  }
  expect(change.mock.calls).toEqual([[2], [12]])
  expect(screen.getByLabelText('Page 12')).toBeSelected()
})

test('breadcrumb expands a hidden path, reports the original index, and ignores the current route', async () => {
  const select = jest.fn()
  const items = ['Home', 'Photos', 'Albums', '2026', 'Trip'].map((label) => ({ id: label, label }))
  await render(<Breadcrumb maxItems={4} items={items} onSelect={select} />)
  expect(screen.queryByText('Photos')).toBeNull()
  await fireEvent.press(screen.getByText('2026'))
  expect(select).toHaveBeenCalledWith(items[3], 3)
  await fireEvent.press(screen.getByLabelText('Show full path'))
  await fireEvent.press(screen.getByText('Photos'))
  await fireEvent.press(screen.getByText('Trip'))
  expect(select).toHaveBeenCalledTimes(2)
  await fireEvent.press(screen.getByLabelText('Shorten path'))
  expect(screen.queryByText('Albums')).toBeNull()
})

test('tree retains nested disclosure and selection while its parent is collapsed', async () => {
  const select = jest.fn()
  await render(<Tree onValueChange={select} items={[{ id: 'a', label: 'A', children: [
    { id: 'b', label: 'B', children: [{ id: 'c', label: 'C' }] }, { id: 'd', label: 'D', disabled: true },
  ] }]} />)
  expect(screen.queryByText('B')).toBeNull()
  for (const name of ['A', 'B', 'C', 'D', 'A']) await fireEvent.press(screen.getByLabelText(name))
  expect(screen.queryByText('C')).toBeNull()
  expect(select.mock.calls).toEqual([['c']])
  await fireEvent.press(screen.getByText('A'))
  expect(screen.getByLabelText('C')).toBeSelected()
})

const steps = [
  { label: 'Name', value: 'name' }, { label: 'Skip', value: 'skip', disabled: true },
  { label: 'Avatar', value: 'avatar' }, { label: 'Finish', value: 'finish' },
]

test('stepper enforces a linear path, skips disabled steps and handles a failed guard', async () => {
  const change = jest.fn()
  const guard = jest.fn().mockResolvedValueOnce(false).mockResolvedValueOnce(true)
  await render(
    <Stepper steps={steps} beforeChange={guard} onValueChange={change}>
      {({ next }) => <Pressable onPress={next}><Text>Next</Text></Pressable>}
    </Stepper>,
  )
  await fireEvent.press(screen.getByText('Finish'))
  await fireEvent.press(screen.getByText('Next'))
  expect(change).not.toHaveBeenCalled()
  await fireEvent.press(screen.getByText('Next'))
  expect(change.mock.calls).toEqual([['avatar']])
  expect(screen.getByLabelText('Avatar')).toBeSelected()
})

test('a rejected step check reports the error and releases navigation for a retry', async () => {
  const reason = new Error('Try again')
  const guard = jest.fn().mockRejectedValueOnce(reason).mockResolvedValueOnce(true)
  const error = jest.fn()
  const change = jest.fn()
  await render(<Stepper steps={steps} beforeChange={guard} onError={error} onValueChange={change} />)
  await fireEvent.press(screen.getByText('Avatar'))
  expect(error.mock.calls).toEqual([[reason]])
  expect(change).not.toHaveBeenCalled()
  expect(screen.getByLabelText('Name')).toBeSelected()
  await fireEvent.press(screen.getByText('Avatar'))
  expect(change.mock.calls).toEqual([['avatar']])
  expect(screen.getByLabelText('Avatar')).toBeSelected()
})

test('stepper cancels an outstanding check if its destination was removed', async () => {
  let allow!: (value: boolean) => void
  const guard = jest.fn(() => new Promise<boolean>((resolve) => { allow = resolve }))
  const change = jest.fn()
  await render(<Stepper steps={steps} beforeChange={guard} onValueChange={change} />)
  await fireEvent.press(screen.getByText('Avatar'))
  await fireEvent.press(screen.getByText('Avatar'))
  expect(guard).toHaveBeenCalledTimes(1)
  await screen.rerender(<Stepper steps={[steps[0], steps[3]]} beforeChange={guard} onValueChange={change} />)
  await act(async () => allow(true))
  expect(change).not.toHaveBeenCalled()
})

test('changing a navigation rule aborts any in-flight step validation', async () => {
  const change = jest.fn()
  const error = jest.fn()
  let release!: (ok: boolean) => void
  let active!: AbortSignal
  const validate = (_from: unknown, _to: unknown, signal: AbortSignal) => {
    active = signal
    return new Promise<boolean>((resolve) => { release = resolve })
  }
  const flow = (linear: boolean) => (
    <Stepper steps={steps} linear={linear} onValueChange={change} beforeChange={validate} onError={error} />
  )
  await render(flow(false))
  await fireEvent.press(screen.getByText('Finish'))
  expect(active.aborted).toBe(false)
  await screen.rerender(flow(true))
  expect(active.aborted).toBe(true)
  await act(async () => release(true))
  expect(change).not.toHaveBeenCalled()
  expect(error).not.toHaveBeenCalled()
  expect(screen.getByLabelText('Avatar')).toBeEnabled()
  await fireEvent.press(screen.getByText('Avatar'))
  expect(active.aborted).toBe(false)
  await screen.unmount()
  expect(active.aborted).toBe(true)
})
