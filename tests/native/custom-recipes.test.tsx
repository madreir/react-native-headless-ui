import { fireEvent, render, screen } from '@testing-library/react-native'
import * as recipes from '../../examples/recipes'

jest.mock('react-native-worklets', () => require('react-native-worklets/src/mock'))
jest.mock('react-native-reanimated', () => require('react-native-reanimated/mock'))

// Exercise the exact custom views offered on the Hook tab and through MCP.
// A newly added hook example needs its own consumer interaction here.
type HookRecipe = Extract<keyof typeof recipes, `${string}HookRecipe`>
const press = (text: string | RegExp) => fireEvent.press(screen.getByText(text))

const interactions: Record<HookRecipe, () => Promise<void>> = {
  async FieldHookRecipe() {
    const input = screen.getByLabelText('Passenger name')
    await fireEvent(input, 'focus')
    expect(input).toHaveStyle({ borderWidth: 2 })
    await fireEvent.changeText(input, ' ')
    expect(screen.getByRole('alert')).toHaveTextContent('Enter a name')
    await fireEvent.changeText(input, 'Ada')
    await fireEvent(input, 'blur')
    expect(input).toHaveStyle({ borderWidth: 1 })
    expect(screen.queryByRole('alert')).toBeNull()
  },
  async CheckboxHookRecipe() {
    const all = screen.getByRole('checkbox', { name: 'All cities' })
    expect(all).toBePartiallyChecked()
    await fireEvent.press(all)
    expect(all).toBeChecked()
    await press('✓ All cities')
    expect(all).not.toBeChecked()
    expect(all).toHaveTextContent('○ All cities')
  },
  async SwitchHookRecipe() {
    const alerts = screen.getByRole('switch', { name: 'Fare alerts' })
    expect(alerts).toBeChecked()
    await fireEvent.press(alerts)
    expect(alerts).not.toBeChecked()
    expect(alerts).toHaveTextContent('Fare alerts · Off')
  },
  async RadioGroupHookRecipe() {
    await press(/Aisle/)
    expect(screen.getByRole('radio', { name: /Aisle/ })).toBeChecked()
    expect(screen.getByRole('radio', { name: /Window/ })).not.toBeChecked()
  },
  async ToggleGroupHookRecipe() {
    await press('Rail')
    await press('Ferry')
    expect(screen.getByRole('togglebutton', { name: 'Bus' })).toBeDisabled()
    await press('✓ Rail')
    expect(screen.getByRole('togglebutton', { name: 'Bus' })).toBeEnabled()
    await press('Bus')
    expect(screen.getByText('✓ Bus')).toBeVisible()
    expect(screen.getByRole('togglebutton', { name: 'Rail' })).toBeDisabled()
  },
  async RatingHookRecipe() {
    const trip = screen.getByRole('adjustable', { name: 'Trip rating' })
    expect(trip).toHaveAccessibilityValue({ now: 3, max: 5 })
    await fireEvent(trip, 'accessibilityAction', { nativeEvent: { actionName: 'increment' } })
    expect(trip).toHaveAccessibilityValue({ now: 4, text: '4 / 5' })
  },
  async DialogHookRecipe() {
    expect(screen.queryByRole('header')).toBeNull()
    await press('Show ticket')
    expect(screen.getByRole('header')).toHaveTextContent('Kyoto · Seat 8A')
    await press('Close ticket')
    expect(screen.queryByRole('header')).toBeNull()
  },
  async TabsHookRecipe() {
    expect(screen.queryByText('Take the train')).toBeNull()
    await press('Tomorrow')
    expect(screen.getByRole('tab', { selected: true })).toHaveTextContent('Tomorrow ✓')
    expect(screen.getByText('Take the train')).toBeVisible()
    expect(screen.queryByText('Visit the lake')).toBeNull()
  },
  async AccordionHookRecipe() {
    await press('+ Tickets')
    await press('+ Luggage')
    expect(screen.getByText('Two adults')).toBeVisible()
    await press('− Tickets')
    expect(screen.queryByText('Two adults')).toBeNull()
    expect(screen.getByText('One bag')).toBeVisible()
  },
  async PaginationHookRecipe() {
    await press('Previous')
    await press('Previous')
    expect(screen.getByText('1 / 15')).toBeVisible()
    expect(screen.getByRole('button', { name: 'Previous page' })).toBeDisabled()
    await press('Next')
    expect(screen.getByText('2 / 15')).toBeVisible()
    expect(screen.getByRole('button', { name: 'Previous page' })).toBeEnabled()
  },
  async FormHookRecipe() {
    await press('Save')
    expect(screen.getByRole('alert')).toHaveTextContent('Enter a name')
    await fireEvent.changeText(screen.getByLabelText('Name'), '  Ada  ')
    await press('Save')
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.getByText('Ada')).toBeVisible()
  },
  async SelectHookRecipe() {
    await press('Delivery · Standard')
    expect(screen.getByRole('radio', { name: 'Standard' })).toBeChecked()
    await press('Express')
    expect(screen.queryByRole('radio')).toBeNull()
    await press('Delivery · Express')
    await press('Cancel')
    expect(screen.getByText('Delivery · Express')).toBeVisible()
  },
  async MultiSelectHookRecipe() {
    await press('Kyoto')
    await press('Tokyo')
    expect(screen.getByRole('checkbox', { name: 'Osaka' })).toBeDisabled()
    await fireEvent.changeText(screen.getByLabelText('Find stops'), 'osa')
    expect(screen.queryByText(/Kyoto/)).toBeNull()
    await press('Clear stops')
    expect(screen.getByText('0 of 2 selected')).toBeVisible()
    expect(screen.getByRole('checkbox', { name: 'Osaka' })).toBeEnabled()
  },
  async ComboboxHookRecipe() {
    const input = screen.getByLabelText('City')
    await fireEvent(input, 'focus')
    await fireEvent.changeText(input, 'zzz')
    expect(screen.getByText('No matching cities')).toBeVisible()
    await fireEvent.changeText(input, 'pr')
    await press('Prague')
    expect(input).toHaveDisplayValue('Prague')
    expect(screen.queryByRole('radio')).toBeNull()
    await fireEvent(input, 'focus')
    expect(screen.getByRole('radio', { name: 'Prague' })).toBeChecked()
  },
  async CalendarHookRecipe() {
    await press('14')
    expect(screen.getByText('14 ✓')).toBeVisible()
    await press('Next month')
    expect(screen.queryByText('14 ✓')).toBeNull()
    await press('Previous month')
    expect(screen.getByText('14 ✓')).toBeVisible()
  },
  async StepperHookRecipe() {
    await press('Continue')
    expect(screen.getByText('Step 2 · Payment')).toBeVisible()
    expect(screen.getByRole('button', { name: 'Continue' })).toBeDisabled()
    await press('Cart')
    expect(screen.getByRole('button', { name: 'Continue' })).toBeEnabled()
  },
  async ColorPickerHookRecipe() {
    await press('#187762')
    expect(screen.getByRole('radio', { name: '#187762' })).toBeChecked()
    expect(screen.getByText('#187762 ✓')).toBeVisible()
    expect(screen.getByText('#3255D8')).toBeVisible()
  },
  async DataTableHookRecipe() {
    await press('25')
    const price = screen.getByRole('button', { name: 'Price' })
    await fireEvent.press(price)
    expect(price).toHaveAccessibilityValue({ text: 'Ascending' })
    expect(screen.getAllByRole('button')[1]).toHaveTextContent('10')
    await fireEvent.press(price)
    expect(screen.getAllByRole('button')[1]).toHaveTextContent('47')
    expect(screen.getByRole('button', { selected: true })).toHaveTextContent('✓ 25')
  },
  async TreeHookRecipe() {
    await press('Japan')
    await fireEvent.press(screen.getByLabelText('Tokyo, 4 trips'))
    await press('Japan')
    expect(screen.queryByLabelText('Tokyo, 4 trips')).toBeNull()
    await press('Japan')
    expect(screen.getByRole('button', { selected: true })).toHaveTextContent('Tokyo 4 ✓')
  },
  async InfiniteListHookRecipe() {
    const last = await screen.findByText('Tokyo')
    expect(screen.queryByText('Kobe')).toBeNull()
    await fireEvent(last, 'endReached', { distanceFromEnd: 0 })
    expect(await screen.findByText('Kobe')).toBeVisible()
    expect(screen.getByText('Kyoto')).toBeVisible()
  },
}

test.each(Object.keys(interactions) as HookRecipe[])('uses custom native views in %s', async (name) => {
  const Demo = recipes[name]
  await render(<Demo />)
  await interactions[name]()
})
