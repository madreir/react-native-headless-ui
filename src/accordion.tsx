import { createContext, useContext, useId } from 'react'
import type { ReactNode } from 'react'
import { Platform, View } from 'react-native'
import type { StyleProp, ViewProps, ViewStyle } from 'react-native'
import { Collapse } from './collapse.js'
import type { CollapseProps } from './collapse.js'
import { Pressable } from './pressable.js'
import type { PressableProps, PressState } from './pressable.js'
import { useControllableState } from './internal/state.js'

const Group = createContext<{ values: readonly string[]; toggle: (value: string) => void } | null>(null)
const Item = createContext<{ open: boolean; toggle: () => void; disabled: boolean; id: string } | null>(null)
const empty: readonly string[] = []

export interface AccordionProps extends ViewProps {
  value?: readonly string[]
  defaultValue?: readonly string[]
  onValueChange?: (value: readonly string[]) => void
  multiple?: boolean
  collapsible?: boolean
}

export function Accordion({
  value, defaultValue = empty, onValueChange, multiple = false, collapsible = true, ...props
}: AccordionProps) {
  const [current, setCurrent] = useControllableState(value, defaultValue, onValueChange)
  const values = multiple ? current : current.slice(0, 1)

  const toggle = (item: string) => {
    if (values.includes(item)) {
      if (collapsible || multiple) setCurrent(values.filter((value) => value !== item))
    } else {
      setCurrent(multiple ? [...values, item] : [item])
    }
  }

  return <Group.Provider value={{ values, toggle }}><View {...props} /></Group.Provider>
}

export function AccordionItem({
  value, disabled = false, ...props
}: ViewProps & { value: string; disabled?: boolean }) {
  const group = useContext(Group)
  const id = useId()
  if (!group) throw new Error('AccordionItem must be inside Accordion')
  return (
    <Item.Provider value={{ id, open: group.values.includes(value), disabled, toggle: () => group.toggle(value) }}>
      <View {...props} />
    </Item.Provider>
  )
}

type TriggerState = PressState & { open: boolean }
export interface AccordionTriggerProps extends Omit<PressableProps, 'children' | 'style'> {
  children?: ReactNode | ((state: TriggerState) => ReactNode)
  style?: StyleProp<ViewStyle> | ((state: TriggerState) => StyleProp<ViewStyle>)
}

export function AccordionTrigger({ children, style, disabled, onPress, accessibilityState, ...props }: AccordionTriggerProps) {
  const item = useContext(Item)
  if (!item) throw new Error('AccordionTrigger must be inside AccordionItem')
  const unavailable = Boolean(disabled || item.disabled)
  return (
    <Pressable
      {...props}
      {...(Platform.OS === 'web' ? { 'aria-controls': item.id + '-content' } : {})}
      nativeID={item.id + '-trigger'}
      disabled={unavailable}
      accessibilityState={{ ...accessibilityState, expanded: item.open, disabled: unavailable }}
      onPress={(event) => { item.toggle(); onPress?.(event) }}
      style={(state) => typeof style === 'function' ? style({ ...state, open: item.open }) : style}
    >
      {(state) => typeof children === 'function' ? children({ ...state, open: item.open }) : children}
    </Pressable>
  )
}

export function AccordionContent(props: Omit<CollapseProps, 'open'>) {
  const item = useContext(Item)
  if (!item) throw new Error('AccordionContent must be inside AccordionItem')
  return <Collapse {...props} nativeID={item.id + '-content'} open={item.open} />
}
