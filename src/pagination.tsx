import type { ReactNode } from 'react'
import { Text, View } from 'react-native'
import type { ViewProps } from 'react-native'
import { isDisabled, useControllableState } from './internal/state.js'
import { pageModel } from './internal/pages.js'
import { StatefulPressable } from './pressable.js'
import type { PressableProps, PressState } from './pressable.js'
import { createPart } from './internal/parts.js'

const LabelPart = createPart('Pagination.label', 'Text', Text)
const RootPart = createPart('Pagination.root', 'View', View)
const EllipsisPart = createPart('Pagination.ellipsis', 'View', View)
const EllipsisLabelPart = createPart('Pagination.ellipsisLabel', 'Text', Text)

export { pageModel }
export type PageState = PressState & { page: number; type: 'page' | 'previous' | 'next'; selected: boolean }
export interface PaginationOptions {
  count: number
  page?: number
  defaultPage?: number
  onPageChange?: (page: number) => void
  siblings?: number
  boundaries?: number
  disabled?: boolean
  previousLabel?: string
  nextLabel?: string
  pageLabel?: (page: number) => string
}

export interface PaginationProps extends Omit<ViewProps, 'children'>, PaginationOptions {
  itemStyle?: PressableProps<PageState>['style']
  renderItem?: (state: PageState) => ReactNode
  renderEllipsis?: (direction: 'before' | 'after') => ReactNode
}

export function usePagination({
  count, page, defaultPage = 1, onPageChange, siblings, boundaries, disabled,
  previousLabel = 'Previous page', nextLabel = 'Next page', pageLabel = (index) => 'Page ' + index,
}: PaginationOptions) {
  const [position, setPosition] = useControllableState(page, defaultPage, onPageChange)
  const { current, total, tokens } = pageModel(count, position, siblings, boundaries)
  const buttonProps = (target: number, type: PageState['type']) => {
    const selected = type === 'page' && target === current
    const label = type === 'page' ? pageLabel(target) : type === 'next' ? nextLabel : previousLabel
    const locked = !!disabled || !Number.isInteger(target) || target < 1 || target > total
    return {
      accessibilityRole: 'button', accessibilityLabel: label,
      accessibilityState: { selected }, disabled: locked,
      onPress: () => { if (!locked && !selected) setPosition(target) },
    } as const
  }
  return {
    page: current, count: total, tokens,
    pageProps: (target: number) => buttonProps(target, 'page'),
    previousProps: buttonProps(current - 1, 'previous'),
    nextProps: buttonProps(current + 1, 'next'),
  }
}

export function Pagination({
  count, page, defaultPage, onPageChange, siblings, boundaries, disabled,
  previousLabel, nextLabel, pageLabel, itemStyle, renderItem, renderEllipsis, style, ...props
}: PaginationProps) {
  const pages = usePagination({
    count, page, defaultPage, onPageChange, siblings, boundaries, disabled: disabled ?? isDisabled(props),
    previousLabel, nextLabel, pageLabel,
  })
  if (pages.count === 0) return null
  const button = (target: number, type: PageState['type']) => {
    const control = type === 'page' ? pages.pageProps(target) : type === 'next' ? pages.nextProps : pages.previousProps
    const { selected } = control.accessibilityState
    return (
      <StatefulPressable part="Pagination.item"
        key={type + target} {...control}
        getState={(state) => ({ ...state, page: target, type, selected })}
        style={itemStyle}
      >
        {renderItem ?? <LabelPart>{type === 'page' ? target : type === 'next' ? '›' : '‹'}</LabelPart>}
      </StatefulPressable>
    )
  }
  return (
    <RootPart {...props} style={[{ flexDirection: 'row', alignItems: 'center' }, style]}>
      {button(pages.page - 1, 'previous')}
      {pages.tokens.map((token) => typeof token === 'number' ? button(token, 'page') : (
        <EllipsisPart key={token}>{renderEllipsis ? renderEllipsis(token) : <EllipsisLabelPart>…</EllipsisLabelPart>}</EllipsisPart>
      ))}
      {button(pages.page + 1, 'next')}
    </RootPart>
  )
}
