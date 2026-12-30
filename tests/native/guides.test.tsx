import { render } from '@testing-library/react-native'
import { Score } from '../../docs/src/rating-part'
import { ConfirmBooking } from '../../docs/src/motion/hold'
import { LoadingCard } from '../../docs/src/motion/press'
import { Routes } from '../../docs/src/motion/tabs'
import { Itinerary } from '../../docs/src/motion/scroll'
import { TrainTimes } from '../../docs/src/motion/header'
import { Destinations } from '../../docs/src/motion/carousel'

jest.mock('react-native-worklets', () => require('react-native-worklets/src/mock'))
jest.mock('react-native-reanimated', () => ({
  ...require('react-native-reanimated/mock'),
  // As in the native API, keep the provided shared value and a callable ref.
  useScrollOffset: (_ref: unknown, offset: unknown) => offset,
  useAnimatedRef: () => jest.fn(),
}))

const examples = { Score, ConfirmBooking, LoadingCard, Routes, Itinerary, TrainTimes, Destinations }
test.each(Object.entries(examples))('renders the documentation snippet for %s', async (_name, Example) => {
  const view = await render(<Example />)
  expect(view.toJSON()).not.toBeNull()
  await view.unmount()
})
