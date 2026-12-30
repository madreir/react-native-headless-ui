import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode, Ref } from 'react'
import { FlatList, Platform } from 'react-native'
import type { FlatListProps } from 'react-native'
import { useRequest } from './internal/request.js'
import { stateLabel } from './internal/state.js'
import { createPart } from './internal/parts.js'

const RootPart = createPart('InfiniteList.root', 'FlatList', FlatList) as <Item>(props: FlatListProps<Item> & { ref?: Ref<FlatList<Item>> }) => ReactNode

type Cursor = string | number
type Operation = 'initial' | 'more' | 'refresh'

export interface ListPage<Item, Key extends Cursor = Cursor> {
  items: readonly Item[]
  nextCursor?: Key | null
}

export interface InfiniteListOptions<Item, Key extends Cursor = Cursor> {
  queryKey?: string | number
  keyExtractor: (item: Item) => string
  loadPage: (context: { cursor: Key | null; signal: AbortSignal }) => Promise<ListPage<Item, Key>>
  onError?: (error: unknown) => void
}

export interface InfiniteListState<Item> {
  items: readonly Item[]
  status: 'idle' | 'loading' | 'loadingMore' | 'refreshing' | 'error'
  error: unknown
  hasMore: boolean
  retry: () => void
  refresh: () => void
  loadMore: () => void
}

export interface InfiniteListProps<Item, Key extends Cursor = Cursor>
  extends InfiniteListOptions<Item, Key>, Omit<FlatListProps<Item>,
    'data' | 'keyExtractor' | 'ListFooterComponent' | 'ListEmptyComponent' | 'refreshing' | 'onRefresh' | 'onEndReached'> {
  ref?: Ref<FlatList<Item>>
  autoLoadMore?: boolean
  pullToRefresh?: boolean
  renderLoading?: (state: InfiniteListState<Item>) => ReactNode
  renderEmpty?: (state: InfiniteListState<Item>) => ReactNode
  renderFooter?: (state: InfiniteListState<Item>) => ReactNode
  renderError?: (state: InfiniteListState<Item>) => ReactNode
}

function merge<Item>(previous: readonly Item[], page: readonly Item[], key: (item: Item) => string) {
  const merged = new Map<string, Item>()
  for (const item of previous) merged.set(key(item), item)
  for (const item of page) merged.set(key(item), item)
  return [...merged.values()]
}

export function useInfiniteList<Item, Key extends Cursor = Cursor>(
  options: InfiniteListOptions<Item, Key>,
): InfiniteListState<Item> {
  const request = useRequest()
  const latest = useRef(options)
  const next = useRef<Key | null>(null)
  const visited = useRef(new Set<Key>())
  const failed = useRef<Operation | null>(null)
  const [{ items, hasMore }, setPage] = useState<{ items: readonly Item[]; hasMore: boolean }>({ items: [], hasMore: false })
  const [status, setStatus] = useState<InfiniteListState<Item>['status']>('loading')
  const [error, setError] = useState<unknown>(null)

  useLayoutEffect(() => { latest.current = options })
  const load = useCallback(async (operation: Operation) => {
    const append = operation === 'more'
    const cursor = append ? next.current : null
    if (append && cursor === null) return
    if (!append) request.abort()
    const signal = request.begin()
    if (!signal) return
    failed.current = null
    setError(null)
    setStatus(append ? 'loadingMore' : operation === 'initial' ? 'loading' : 'refreshing')
    const { loadPage, keyExtractor } = latest.current
    let page: ListPage<Item, Key>
    try {
      page = await loadPage({ cursor, signal })
    } catch (reason) {
      if (request.finish(signal)) {
        failed.current = operation
        setStatus('error')
        setError(() => reason)
        latest.current.onError?.(reason)
      }
      return
    }
    if (!request.finish(signal)) return
    if (!append) visited.current.clear()
    if (cursor !== null) visited.current.add(cursor)
    const key = page.nextCursor
    const more = key != null && !visited.current.has(key)
    next.current = more ? key : null
    setPage((previous) => ({ items: merge(append ? previous.items : [], page.items, keyExtractor), hasMore: more }))
    setStatus('idle')
  }, [request])

  useLayoutEffect(() => {
    next.current = null
    visited.current.clear()
    setPage({ items: [], hasMore: false })
    void load('initial')
    return request.abort
  }, [load, request, options.queryKey])

  return {
    items, status, error, hasMore,
    refresh: () => { void load('refresh') },
    loadMore: () => { if (!failed.current) void load('more') },
    retry: () => { if (failed.current) void load(failed.current) },
  }
}

export function InfiniteList<Item, Key extends Cursor = Cursor>({
  loadPage, queryKey, onError, keyExtractor, autoLoadMore = true, pullToRefresh = true,
  renderLoading, renderEmpty, renderFooter, renderError, accessibilityState, ...props
}: InfiniteListProps<Item, Key>) {
  const state = useInfiniteList({ queryKey, loadPage, keyExtractor, onError })
  const { status, items } = state
  const busy = status !== 'idle' && status !== 'error'
  const footer = status === 'error' ? renderError ?? renderFooter : renderFooter
  return (
    <RootPart
      onEndReachedThreshold={0.3} {...props} data={items} keyExtractor={keyExtractor}
      accessibilityState={{ busy, ...accessibilityState }}
      accessibilityLabel={stateLabel(Platform.OS, accessibilityState?.busy ?? busy, props.accessibilityLabel)}
      refreshing={status === 'refreshing'} onRefresh={pullToRefresh ? state.refresh : undefined}
      onEndReached={autoLoadMore && status === 'idle' && state.hasMore ? state.loadMore : undefined}
      ListEmptyComponent={items.length || status === 'error' ? undefined : <>{busy ? renderLoading?.(state) : renderEmpty?.(state)}</>}
      ListFooterComponent={status === 'loading' || !footer ? undefined : <>{footer(state)}</>}
    />
  )
}
