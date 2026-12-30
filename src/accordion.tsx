import { createContext, useContext, useId, useMemo } from 'react'
import { Platform, View } from 'react-native'
import type { ViewProps } from 'react-native'
import { Collapse } from './collapse.js'
import type { CollapseProps } from './collapse.js'
import { StatefulPressable } from './pressable.js'
import type { PressableProps, PressState } from './pressable.js'
import { isDisabled, useControllableState } from './internal/state.js'
import { useAnimationState } from './internal/animation.js'
import type { StateAnimation } from './internal/animation.js'
import { createPart } from './internal/parts.js'

const RootPart = createPart('Accordion.root', 'View', View)
const ItemPart = createPart('Accordion.item', 'View', View)

const Group = createContext<ReturnType<typeof useAccordion> | null>(null)
const Item = createContext<{ open: boolean; toggle: () => void; disabled: boolean; id: string } | null>(null)
const empty: readonly string[] = []

export interface AccordionState {
  value: readonly string[]
}

export interface AccordionOptions {
  value?: readonly string[]
  defaultValue?: readonly string[]
  onValueChange?: (value: readonly string[]) => void
  multiple?: boolean
  collapsible?: boolean
}

export interface AccordionProps extends ViewProps, AccordionOptions {
  animation?: StateAnimation<AccordionState>
}

export function useAccordion({
  value, defaultValue = empty, onValueChange, multiple = false, collapsible = true,
}: AccordionOptions = {}) {
  const [current, setCurrent] = useControllableState(value, defaultValue, onValueChange)
  const values = useMemo(() => multiple ? current : current.slice(0, 1), [current, multiple])
  const isOpen = (item: string) => values.includes(item)
  const triggerProps = (item: string, disabled = false) => {
    const expanded = isOpen(item)
    return {
      accessibilityRole: 'button',
      accessibilityState: { expanded, disabled },
      disabled,
      onPress: () => {
        if (disabled) return
        if (!expanded) setCurrent(multiple ? [...values, item] : [item])
        else if (collapsible || multiple) setCurrent(values.filter((value) => value !== item))
      },
    } as const
  }
  return { value: values, isOpen, triggerProps }
}

export function Accordion({
  value, defaultValue, onValueChange, multiple, collapsible, animation, ...props
}: AccordionProps) {
  const group = useAccordion({ value, defaultValue, onValueChange, multiple, collapsible })
  useAnimationState(animation, { value: group.value })
  const Root = animation?.hosts.View ?? View
  return <Group.Provider value={group}><RootPart host={Root} {...props} /></Group.Provider>
}

export interface AccordionItemState {
  open: boolean
  disabled: boolean
}

export interface AccordionItemProps extends ViewProps {
  value: string
  disabled?: boolean
  animation?: StateAnimation<AccordionItemState>
}

export function AccordionItem({ value, disabled: disabledProp, animation, ...props }: AccordionItemProps) {
  const group = useContext(Group)
  const id = useId()
  const open = group?.isOpen(value) ?? false
  const disabled = disabledProp ?? isDisabled(props)
  useAnimationState(animation, { open, disabled })
  const Root = animation?.hosts.View ?? View
  if (!group) throw new Error('AccordionItem must be inside Accordion')
  return (
    <Item.Provider value={{ id, open, disabled, toggle: group.triggerProps(value, disabled).onPress }}>
      <ItemPart host={Root} {...props} />
    </Item.Provider>
  )
}

export type AccordionTriggerState = PressState & { open: boolean }
export type AccordionTriggerProps = PressableProps<AccordionTriggerState>

export function AccordionTrigger(props: AccordionTriggerProps) {
  const item = useContext(Item)
  if (!item) throw new Error('AccordionTrigger must be inside AccordionItem')
  const { open } = item
  const unavailable = item.disabled || isDisabled(props)
  return (
    <StatefulPressable part="Accordion.trigger"
      {...props}
      getState={(state) => ({ ...state, open })}
      {...(Platform.OS === 'web' ? { 'aria-controls': item.id + '-content' } : {})}
      nativeID={item.id + '-trigger'}
      disabled={unavailable}
      accessibilityState={{ ...props.accessibilityState, expanded: open, disabled: unavailable }}
      onPress={(event) => { item.toggle(); props.onPress?.(event) }}
    />
  )
}

export function AccordionContent(props: Omit<CollapseProps, 'open'>) {
  const item = useContext(Item)
  if (!item) throw new Error('AccordionContent must be inside AccordionItem')
  return <Collapse {...props} nativeID={item.id + '-content'} open={item.open} />
}
