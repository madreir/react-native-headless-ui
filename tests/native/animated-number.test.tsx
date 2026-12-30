import { StyleSheet, useWindowDimensions } from 'react-native'
import { render, renderHook, screen } from '@testing-library/react-native'
import { useSharedValue } from 'react-native-reanimated'
import { AnimatedNumber } from '@madreir/react-native-headless-ui/animated-number'

jest.mock('react-native-worklets', () => require('react-native-worklets/src/mock'))
jest.mock('react-native-reanimated', () => require('react-native-reanimated/mock'))
jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({ default: jest.fn() }))

function fontScale(fontScale: number) {
  jest.mocked(useWindowDimensions).mockReturnValue({ width: 375, height: 812, scale: 3, fontScale })
}

function heights() {
  return screen.getAllByText('7', { includeHiddenElements: true })
    .map((digit) => StyleSheet.flatten(digit.props.style).height).filter(Boolean)
}

test('the rolling strip follows font scale changes without multiplying the font twice', async () => {
  fontScale(1)
  await render(<AnimatedNumber value={7} lineHeight={40} />)
  expect(heights()).toEqual([40, 40, 40])
  fontScale(1.75)
  await screen.rerender(<AnimatedNumber value={7} lineHeight={40} />)
  expect(heights()).toEqual([70, 70, 70])
  expect(screen.getAllByText('7', { includeHiddenElements: true })[0]).toHaveStyle({ lineHeight: 40 })
  expect(screen.getByLabelText('7')).toBeOnTheScreen()
})

test('scaling limits apply to both digits and separators', async () => {
  fontScale(2)
  await render(<AnimatedNumber value={7} lineHeight={40} locale="en-US"
    formatOptions={{ style: 'currency', currency: 'USD', maximumFractionDigits: 0 }} maxFontSizeMultiplier={1.5} />)
  expect(heights()).toEqual([60, 60, 60])
  expect(screen.getByText('$', { includeHiddenElements: true }).props.maxFontSizeMultiplier).toBe(1.5)
  await screen.rerender(<AnimatedNumber value={7} lineHeight={40} allowFontScaling={false} />)
  expect(heights()).toEqual([40, 40, 40])
})

test('the fallback without formatToParts preserves grouped digits, directional marks and currency', async () => {
  fontScale(1)
  const descriptor = Object.getOwnPropertyDescriptor(Intl.NumberFormat.prototype, 'formatToParts')!
  const format = { style: 'currency', currency: 'EUR' } as const
  const value = -1234567.89
  // Some Hermes environments expose the formatted string only.
  Object.defineProperty(Intl.NumberFormat.prototype, 'formatToParts', { configurable: true, value: undefined })
  try {
    for (const locale of ['en-IN', 'fr-FR', 'ar-EG-u-nu-arab']) {
      const expected = new Intl.NumberFormat(locale, format).format(value)
      await render(<AnimatedNumber value={value} locale={locale} formatOptions={format} />)
      expect(screen.getAllByLabelText(expected)).toHaveLength(1)
      // The unscaled measurement labels contain the current digits.
      // Ignore the fixed-height strips that also contain all the other digits.
      const visible = screen.getAllByText(/.*/, { includeHiddenElements: true })
        .filter((node) => StyleSheet.flatten(node.props.style).height === undefined)
        .map((node) => node.props.children).join('')
      expect(visible).toBe(expected)
      await screen.unmount()
    }
  } finally {
    Object.defineProperty(Intl.NumberFormat.prototype, 'formatToParts', descriptor)
  }
})

test('counting updates the external value and exposes one complete localized amount', async () => {
  fontScale(1)
  const { result } = await renderHook(() => useSharedValue(0))
  const format = { style: 'currency', currency: 'EUR' } as const
  const count = (value: number) => (
    <AnimatedNumber mode="count" value={value} locale="fr-FR" formatOptions={format}
      animatedValue={result.current} accessibilityLiveRegion="polite" />
  )
  const label = (value: number) => new Intl.NumberFormat('fr-FR', format).format(value)
  await render(count(1000))
  expect(result.current.get()).toBe(1000)
  expect(screen.getAllByLabelText(label(1000))).toHaveLength(1)
  await screen.rerender(count(-10.25))
  expect(result.current.get()).toBe(-10.25)
  expect(screen.getByLabelText(label(-10.25)).props.accessibilityLiveRegion).toBe('polite')
})

test('a nonfinite reading uses a plain label and the next valid amount can roll again', async () => {
  fontScale(1)
  await render(<AnimatedNumber value={NaN} accessibilityLabel="Awaiting quote" locale="en-US" />)
  expect(screen.getByLabelText('Awaiting quote')).toBeOnTheScreen()
  expect(screen.getByText('NaN', { includeHiddenElements: true })).toBeOnTheScreen()
  await screen.rerender(<AnimatedNumber value={7} lineHeight={36} locale="en-US" />)
  expect(screen.queryByLabelText('Awaiting quote')).toBeNull()
  expect(screen.getByLabelText('7')).toBeOnTheScreen()
  expect(heights()).toEqual([36, 36, 36])
})
