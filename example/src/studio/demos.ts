import type { ComponentType } from 'react'
import type { EntryId } from './library'
import { inputs } from './inputs'
import { choices } from './choices'
import { dates } from './dates'
import { navigation } from './navigation'
import { overlays } from './overlays'
import { gestures } from './gestures'
import { motion } from './motion'
import { data } from './data'
import { forms } from './forms'
import { Palette } from './Palette'
import { Feed } from './Feed'

export const demos = {
  ...inputs, ...choices, ...dates, ...overlays, ...navigation, ...data, ...gestures, ...motion, ...forms,
  'color-picker': Palette, 'infinite-list': Feed,
} satisfies Record<EntryId, ComponentType>
