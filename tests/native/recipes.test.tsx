import { AnimatedParts } from '@madreir/react-native-headless-ui/reanimated'
import { render } from '@testing-library/react-native'
import * as recipes from '../../examples/recipes'

jest.mock('react-native-worklets', () => require('react-native-worklets/src/mock'))
jest.mock('react-native-reanimated', () => require('react-native-reanimated/mock'))

// TypeScript only checks shapes. Resolve the real public modules and catch
// missing providers, unbound exports and errors raised by effects on mount.
test.each(Object.entries(recipes))('mounts and unmounts %s', async (_name, Recipe) => {
  const errors = jest.spyOn(console, 'error')
  try {
    const view = await render(<Recipe />)
    expect(view.toJSON()).not.toBeNull()
    await view.unmount()
    expect(errors).not.toHaveBeenCalled()
  } finally {
    errors.mockRestore()
  }
})


test.each(Object.entries(recipes))('mounts %s inside AnimatedParts', async (_name, Recipe) => {
  const errors = jest.spyOn(console, 'error')
  try {
    const view = await render(<AnimatedParts><Recipe /></AnimatedParts>)
    expect(view.toJSON()).not.toBeNull()
    await view.unmount()
    expect(errors).not.toHaveBeenCalled()
  } finally {
    errors.mockRestore()
  }
})
