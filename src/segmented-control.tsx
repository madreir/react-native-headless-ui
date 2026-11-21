import { Tabs } from './tabs.js'
import type { TabsProps } from './tabs.js'

export function SegmentedControl(props: Omit<TabsProps, 'variant'>) {
  return <Tabs {...props} variant="segmented" />
}

export { TabList as SegmentList, Tab as Segment, TabIndicator as SegmentIndicator } from './tabs.js'
export type { TabProps as SegmentProps, TabState as SegmentState } from './tabs.js'
