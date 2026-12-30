import { Text } from 'react-native'
import { act, fireEvent, render, renderHook, screen } from '@testing-library/react-native'
import { InfiniteList, useInfiniteList } from '@madreir/react-native-headless-ui/infinite-list'
import { Pressable } from '@madreir/react-native-headless-ui/pressable'

test('infinite list merges by key, accepts zero cursors and terminates cyclic pagination', async () => {
  const calls: (number | null)[] = []
  const { result } = await renderHook(() => useInfiniteList<{ id: string; label: string }, number>({
    keyExtractor: (item) => item.id,
    loadPage: async ({ cursor }) => {
      calls.push(cursor)
      if (cursor === null) return { items: [{ id: 'a', label: 'One' }], nextCursor: 0 }
      if (cursor === 0) return { items: [{ id: 'a', label: 'New' }, { id: 'b', label: 'Two' }], nextCursor: 1 }
      return { items: [{ id: 'c', label: 'Three' }], nextCursor: 0 }
    },
  }))
  expect(result.current.hasMore).toBe(true)
  await act(() => { result.current.loadMore(); result.current.loadMore() })
  expect(result.current.items.map((row) => row.label)).toEqual(['New', 'Two'])
  await act(() => result.current.loadMore())
  await act(() => result.current.loadMore())
  expect(result.current.items).toHaveLength(3)
  expect(result.current.hasMore).toBe(false)
  expect(calls).toEqual([null, 0, 1])
})

test('infinite list preserves rows on a failed append and retries the failed cursor only on demand', async () => {
  const onError = jest.fn()
  const loadPage = jest.fn().mockResolvedValueOnce({ items: ['A'], nextCursor: 'page-2' })
    .mockRejectedValueOnce('offline').mockResolvedValueOnce({ items: ['B'] }).mockResolvedValueOnce({ items: [] })
  const { result } = await renderHook(() => useInfiniteList({ loadPage, keyExtractor: String, onError }))
  await act(() => result.current.loadMore())
  expect(onError).toHaveBeenCalledWith('offline')
  expect(result.current).toMatchObject({ status: 'error', items: ['A'], hasMore: true })
  await act(() => result.current.loadMore())
  expect(loadPage).toHaveBeenCalledTimes(2)
  await act(() => result.current.retry())
  expect(loadPage.mock.calls[2][0].cursor).toBe('page-2')
  expect(result.current.items).toEqual(['A', 'B'])
  await act(() => result.current.refresh())
  expect(result.current).toMatchObject({ status: 'idle', items: [], hasMore: false })
})

test('query changes, refresh and unmount abort outstanding loads even when the loader ignores signals', async () => {
  const calls: { resolve: (value: { items: string[] }) => void; signal: AbortSignal }[] = []
  const { result, rerender, unmount } = await renderHook((key: string) => useInfiniteList<string>({
    queryKey: key, keyExtractor: String,
    loadPage: ({ signal }) => new Promise((resolve) => calls.push({ resolve, signal })),
  }), { initialProps: 'first' })
  await rerender('second')
  expect(calls[0].signal.aborted).toBe(true)
  await act(() => calls[1].resolve({ items: ['New'] }))
  await act(() => calls[0].resolve({ items: ['Old'] }))
  expect(result.current.items).toEqual(['New'])
  await act(() => result.current.refresh())
  await act(() => result.current.refresh())
  expect(calls[2].signal.aborted).toBe(true)
  await unmount()
  expect(calls[3].signal.aborted).toBe(true)
})

test('infinite list allows a custom load button, retry UI and empty state', async () => {
  const loadPage = jest.fn().mockRejectedValueOnce('offline').mockResolvedValueOnce({ items: [], nextCursor: 4 })
    .mockResolvedValueOnce({ items: ['Kyoto'] })
  await render(<InfiniteList<string> loadPage={loadPage} keyExtractor={String} autoLoadMore={false}
    renderItem={({ item }) => <Text>{item}</Text>} renderEmpty={() => <Text>Empty</Text>}
    renderError={({ retry }) => <Pressable onPress={retry}><Text>Retry</Text></Pressable>}
    renderFooter={({ hasMore, loadMore }) => hasMore ? <Pressable onPress={loadMore}><Text>More</Text></Pressable> : null} />)
  await fireEvent.press(screen.getByText('Retry'))
  expect(screen.getByText('Empty')).toBeVisible()
  await fireEvent.press(screen.getByText('More'))
  expect(screen.getByText('Kyoto')).toBeVisible()
  expect(screen.queryByText('More')).toBeNull()
})
