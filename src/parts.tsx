import { PartScope } from './internal/parts.js'
import type { PartsProps } from './internal/parts.js'

export { usePressableState } from './internal/parts.js'
export type { PressablePartState, PartName, PartProps, PartStyles, PartComponents, PartsProps } from './internal/parts.js'

/** Override individual native hosts or styles within a subtree. */
export function Parts(props: PartsProps) {
  return <PartScope {...props} />
}
