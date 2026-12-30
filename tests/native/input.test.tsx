import { Text } from 'react-native'
import { act, fireEvent, render, screen, userEvent } from '@testing-library/react-native'
import { Command } from '@madreir/react-native-headless-ui/command'
import { Combobox } from '@madreir/react-native-headless-ui/combobox'
import { MaskedInput } from '@madreir/react-native-headless-ui/masked-input'
import { TextArea } from '@madreir/react-native-headless-ui/text-area'
import { EditableText } from '@madreir/react-native-headless-ui/editable-text'
import { Highlight } from '@madreir/react-native-headless-ui/highlight'
import { MultiSelect } from '@madreir/react-native-headless-ui/multi-select'
import { NumberField } from '@madreir/react-native-headless-ui/number-field'
import { OtpInput } from '@madreir/react-native-headless-ui/otp-input'
import { PasswordField } from '@madreir/react-native-headless-ui/password-field'
import { PinPad } from '@madreir/react-native-headless-ui/pin-pad'
import { Pressable } from '@madreir/react-native-headless-ui/pressable'
import { Rating } from '@madreir/react-native-headless-ui/rating'
import { SearchField } from '@madreir/react-native-headless-ui/search-field'
import { TagsInput } from '@madreir/react-native-headless-ui/tags-input'

afterEach(() => { jest.useRealTimers() })

test('text controls respect native disabled flags while preserving other accessibility state', async () => {
  const native = { accessibilityState: { disabled: true, busy: true } }
  const aria = { 'aria-disabled': true, accessibilityState: { busy: true } }
  await render(<>
    <TextArea accessibilityLabel="Note" {...native} />
    <MaskedInput mask="###" accessibilityLabel="Reference" {...aria} />
    <PasswordField accessibilityLabel="Password" {...native} />
    <SearchField accessibilityLabel="Query" {...aria} />
    <OtpInput accessibilityLabel="Code" {...native} />
    <Combobox accessibilityLabel="City" options={[]} inputProps={aria} />
    <NumberField accessibilityLabel="Seats" inputProps={native} />
    <TagsInput accessibilityLabel="Labels" inputProps={aria} />
  </>)
  for (const label of ['Note', 'Reference', 'Password', 'Query', 'Code', 'City', 'Seats', 'Labels']) {
    const input = screen.getByLabelText(label)
    expect(input).toHaveProp('editable', false)
    expect(input).toBeDisabled()
    expect(input).toBeBusy()
  }
})

test('disabled owners lock native number and tag inputs even with an explicit readOnly=false', async () => {
  const props = { readOnly: false }
  await render(<>
    <NumberField disabled accessibilityLabel="Seats" inputProps={props} />
    <TagsInput disabled accessibilityLabel="Labels" inputProps={props} />
  </>)
  for (const label of ['Seats', 'Labels']) {
    const input = screen.getByLabelText(label)
    expect(input).toHaveProp('editable', false)
    expect(input).toBeDisabled()
  }
})

test('locking just the keyboard discards a pending number draft and keeps the step buttons active', async () => {
  const change = jest.fn()
  const price = (readOnly: boolean) => <NumberField accessibilityLabel="Price" defaultValue={5}
    inputProps={{ readOnly }} onValueChange={change} />
  await render(price(false))
  await fireEvent.changeText(screen.getByLabelText('Price'), '25')
  await screen.rerender(price(true))
  expect(screen.getByLabelText('Price')).toHaveDisplayValue('5')
  await fireEvent.press(screen.getByLabelText('Increase'))
  expect(change).toHaveBeenCalledWith(6)
})

test('OTP accepts a pasted string in one native field and completes only on changed codes', async () => {
  const complete = jest.fn()
  await render(<OtpInput accessibilityLabel="Code" length={4} onComplete={complete} />)
  const input = screen.getByLabelText('Code')
  await fireEvent.changeText(input, '12-٣4 56')
  expect(input).toHaveDisplayValue('1234')
  await fireEvent.changeText(input, '1234!')
  await fireEvent.changeText(input, '123')
  await fireEvent.changeText(input, '1235')
  expect(complete.mock.calls).toEqual([['1234'], ['1235']])
})

test('masked OTP never passes raw characters to custom slots', async () => {
  const slot = jest.fn(() => null)
  await render(<OtpInput accessibilityLabel="Code" secureTextEntry length={2} defaultValue="3" renderSlot={slot} />)
  expect(slot).toHaveBeenCalledWith(expect.objectContaining({ character: '•', index: 0 }))
  expect(slot).toHaveBeenCalledWith(expect.objectContaining({ character: '', index: 1 }))
})

test('controlled OTP reports normalized edits without changing the supplied value', async () => {
  const change = jest.fn()
  await render(<OtpInput accessibilityLabel="Code" type="alphanumeric" value="ABC" onValueChange={change} />)
  const input = screen.getByLabelText('Code')
  await fireEvent.changeText(input, 'ab-cDEF')
  expect(change).toHaveBeenCalledWith('ABCDEF')
  expect(input).toHaveDisplayValue('ABC')
})

test('PIN pad keeps leading zeros, blocks overflow and allows deleting or clearing', async () => {
  const complete = jest.fn()
  const change = jest.fn()
  await render(<PinPad length={2} onValueChange={change} onComplete={complete} />)
  for (const key of ['Delete', '0', '6', '5', 'Delete', '7', 'Clear']) await fireEvent.press(screen.getByLabelText(key))
  expect(complete.mock.calls).toEqual([['06'], ['07']])
  expect(change.mock.calls).toEqual([['0'], ['06'], ['0'], ['07'], ['']])
})

test('password can be revealed and gets masked again on blur', async () => {
  await render(<PasswordField accessibilityLabel="Password" />)
  const input = screen.getByLabelText('Password')
  expect(input).toHaveProp('secureTextEntry', true)
  await fireEvent.press(screen.getByLabelText('Show password'))
  expect(input).toHaveProp('secureTextEntry', false)
  await fireEvent(input, 'blur')
  expect(input).toHaveProp('secureTextEntry', true)
})

test('search cancels obsolete queries on clear and on unmount', async () => {
  jest.useFakeTimers()
  const search = jest.fn()
  await render(<SearchField accessibilityLabel="Find" delay={300} onSearch={search} />)
  const input = screen.getByLabelText('Find')
  for (const text of ['a', 'ab']) await fireEvent.changeText(input, text)
  await act(() => { jest.advanceTimersByTime(300) })
  await fireEvent.changeText(input, 'abc')
  await fireEvent.press(screen.getByLabelText('Clear'))
  await act(() => { jest.advanceTimersByTime(300) })
  await fireEvent.changeText(input, 'gone')
  await screen.unmount()
  await act(() => { jest.advanceTimersByTime(300) })
  expect(search.mock.calls).toEqual([['ab'], ['']])
})

test('submitting a search flushes its timer once', async () => {
  jest.useFakeTimers()
  const search = jest.fn()
  await render(<SearchField accessibilityLabel="Find" onSearch={search} />)
  const input = screen.getByLabelText('Find')
  await fireEvent.changeText(input, 'zip')
  await fireEvent(input, 'submitEditing')
  await act(() => { jest.runOnlyPendingTimers() })
  expect(search.mock.calls).toEqual([['zip']])
})

test('number drafts tolerate a sign and a comma, commit on submit and revert invalid input', async () => {
  const change = jest.fn()
  await render(<NumberField accessibilityLabel="Price" min={-5} max={5} onValueChange={change} />)
  const input = screen.getByLabelText('Price')
  await fireEvent(input, 'focus')
  await fireEvent.changeText(input, '-')
  expect(input).toHaveDisplayValue('-')
  await fireEvent.changeText(input, '-2,5')
  expect(change).not.toHaveBeenCalled()
  await fireEvent(input, 'submitEditing')
  await fireEvent(input, 'blur')
  await fireEvent.changeText(input, 'NaN')
  await fireEvent(input, 'blur')
  expect(input).toHaveDisplayValue('-2.5')
  expect(change.mock.calls).toEqual([[-2.5]])
})

test('a non-finite numeric bound falls back to the default and preserves the other bound', async () => {
  await render(<NumberField accessibilityLabel="Price" min={NaN} max={4} defaultValue={5} />)
  expect(screen.getByLabelText('Price')).toHaveDisplayValue('4')
  await fireEvent.press(screen.getByLabelText('Decrease'))
  expect(screen.getByLabelText('Price')).toHaveDisplayValue('3')
})

test('number buttons clamp fractional steps and a formatted value becomes editable', async () => {
  await render(<NumberField accessibilityLabel="Tip" min={0} defaultValue={0.9} max={1} step={0.2} format={(v) => v + ' €'} />)
  const field = screen.getByLabelText('Tip')
  expect(field).toHaveDisplayValue('0.9 €')
  await fireEvent(field, 'focus')
  expect(field).toHaveDisplayValue('0.9')
  await fireEvent.press(screen.getByLabelText('Increase'))
  expect(screen.getByLabelText('Increase')).toBeDisabled()
  expect(field).toHaveDisplayValue('1 €')
  await fireEvent.press(screen.getByLabelText('Decrease'))
  expect(field).toHaveDisplayValue('0.8 €')
})

test('tags commit pasted tokens, validate and preserve a partial draft', async () => {
  const reject = jest.fn()
  const change = jest.fn()
  await render(<TagsInput accessibilityLabel="Labels" defaultValue={['Art']} maxTags={3}
    onReject={reject} validate={(tag) => tag.length > 1} onValueChange={change} />)
  const input = screen.getByLabelText('Labels')
  await fireEvent.changeText(input, 'Art, a, Clay;Blue')
  expect(input).toHaveDisplayValue('Blue')
  expect(screen.getByLabelText('Remove Clay')).toBeVisible()
  expect(reject.mock.calls).toEqual([['Art', 'duplicate'], ['a', 'invalid']])
  await fireEvent(input, 'submitEditing')
  await fireEvent.press(screen.getByLabelText('Remove Clay'))
  expect(change).toHaveBeenLastCalledWith(['Art', 'Blue'])
})

test('a backspace in an empty tag draft removes only the last token', async () => {
  await render(<TagsInput accessibilityLabel="Labels" defaultValue={['A', 'B']} />)
  await fireEvent(screen.getByLabelText('Labels'), 'keyPress', { nativeEvent: { key: 'Backspace' } })
  expect(screen.getByText('A')).toBeVisible()
  expect(screen.queryByText('B')).toBeNull()
})

test('invalid inline rename stays editable, cancellation rolls back, a valid rename commits', async () => {
  const change = jest.fn()
  await render(
    <EditableText accessibilityLabel="Title" defaultValue="Old" onValueChange={change}
      validate={(text) => text.trim() ? null : 'Missing title'}
      renderActions={({ save, cancel }) => <>
        <Pressable onPress={save}><Text>Save</Text></Pressable>
        <Pressable onPress={cancel}><Text>Cancel</Text></Pressable>
      </>}
    />,
  )
  await fireEvent.press(screen.getByText('Old'))
  await fireEvent.changeText(screen.getByLabelText('Title'), ' ')
  await fireEvent.press(screen.getByText('Save'))
  expect(screen.getByRole('alert')).toHaveTextContent('Missing title')
  await fireEvent.press(screen.getByText('Cancel'))
  await fireEvent.press(screen.getByText('Old'))
  await fireEvent.changeText(screen.getByLabelText('Title'), 'New')
  await fireEvent.press(screen.getByText('Save'))
  expect(screen.getByText('New')).toBeVisible()
  expect(change.mock.calls).toEqual([['New']])
})

test('inline text forwards blur and submit, and discards an unfinished edit when disabled', async () => {
  const change = jest.fn()
  const onBlur = jest.fn()
  const onSubmitEditing = jest.fn()
  const view = (disabled: boolean) => (
    <EditableText accessibilityLabel="Note" defaultValue="Day" disabled={disabled}
      inputProps={{ onBlur, onSubmitEditing }} onValueChange={change} />
  )
  await render(view(false))
  await fireEvent.press(screen.getByText('Day'))
  await fireEvent.changeText(screen.getByLabelText('Note'), 'Night')
  await fireEvent(screen.getByLabelText('Note'), 'blur')
  expect(onBlur).toHaveBeenCalledTimes(1)
  await fireEvent.press(screen.getByText('Night'))
  await fireEvent.changeText(screen.getByLabelText('Note'), 'Noon')
  await fireEvent(screen.getByLabelText('Note'), 'submitEditing')
  expect(onSubmitEditing).toHaveBeenCalledTimes(1)
  await fireEvent.press(screen.getByText('Noon'))
  await fireEvent.changeText(screen.getByLabelText('Note'), 'Draft')
  await screen.rerender(view(true))
  expect(screen.getByLabelText('Note, Noon')).toBeDisabled()
  expect(screen.queryByDisplayValue('Draft')).toBeNull()
  expect(change.mock.calls).toEqual([['Night'], ['Noon']])
})

test('ratings respond to adjustable actions and enforce bounds', async () => {
  const change = jest.fn()
  await render(<Rating accessibilityLabel="Stars" max={3} defaultValue={2} onValueChange={change} />)
  const rating = screen.getByLabelText('Stars')
  for (const actionName of ['increment', 'increment', 'decrement', 'decrement', 'decrement']) {
    await fireEvent(rating, 'accessibilityAction', { nativeEvent: { actionName } })
  }
  expect(change.mock.calls).toEqual([[3], [2], [1]])
})

test('multi-select filters by keyword and preserves disabled selections when clearing', async () => {
  const change = jest.fn()
  await render(<MultiSelect accessibilityLabel="People" searchable searchProps={{ accessibilityLabel: 'Search' }}
    options={[{ value: 'alex', label: 'Alex', disabled: true }, { value: 'bea', label: 'Bea', keywords: ['producer'] },
      { value: 'chen', label: 'Chen' }]}
    defaultValue={['alex']} maxSelected={2} onValueChange={change}
    renderSummary={({ clear }) => <Pressable onPress={clear}><Text>Reset</Text></Pressable>}
  />)
  await fireEvent.changeText(screen.getByLabelText('Search'), 'prod')
  expect(screen.queryByText('Chen')).toBeNull()
  await fireEvent.press(screen.getByText('Bea'))
  await fireEvent.press(screen.getByLabelText('Clear'))
  expect(screen.getByRole('checkbox', { name: 'Chen' })).toBeDisabled()
  await fireEvent.press(screen.getByText('Reset'))
  expect(change.mock.calls).toEqual([[['alex', 'bea']], [['alex']]])
})

test('command selects the first enabled match on keyboard submit and displays an empty state', async () => {
  const onSelect = jest.fn()
  await render(<Command accessibilityLabel="Jump" items={[
    { label: 'Open', id: 'one', disabled: true }, { label: 'Open file', id: 'two', group: 'Files' },
  ]} onSelect={onSelect} renderEmpty={(query) => <Text>Missing {query}</Text>} />)
  const input = screen.getByLabelText('Jump')
  await userEvent.setup().type(input, 'open', { submitEditing: true })
  expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: 'two' }))
  await fireEvent.changeText(input, 'remote')
  expect(screen.getByText('Missing remote')).toBeVisible()
})

test('highlight renders the original label and customizes only matched parts', async () => {
  await render(<Highlight text="São Paulo" query="sao" renderPart={({ match, text }) => match ? text.toUpperCase() : text} />)
  expect(screen.getByLabelText('São Paulo')).toHaveTextContent('SÃO Paulo')
})

test('search discards work when the controlled owner replaces the accepted query', async () => {
  jest.useFakeTimers()
  const search = jest.fn()
  const field = (value: string) => <SearchField value={value} accessibilityLabel="Find" onSearch={search} />
  await render(field(''))
  await fireEvent.changeText(screen.getByLabelText('Find'), 'kyoto')
  await screen.rerender(field('kyoto'))
  await screen.rerender(field('osaka'))
  await act(() => { jest.advanceTimersByTime(600) })
  expect(search).not.toHaveBeenCalled()
})

test('OTP exposes the current native selection to slots and passes the event through', async () => {
  const change = jest.fn()
  await render(<OtpInput length={4} defaultValue="123" accessibilityLabel="Code" onSelectionChange={change}
    renderSlot={({ index, active }) => <Text testID={'slot-' + index}>{active ? 'active' : 'idle'}</Text>} />)
  const input = screen.getByLabelText('Code')
  await fireEvent(input, 'focus')
  const event = { nativeEvent: { selection: { start: 1, end: 1 } } }
  await fireEvent(input, 'selectionChange', event)
  expect(change).toHaveBeenCalledWith(event)
  expect(screen.getByTestId('slot-1', { includeHiddenElements: true })).toHaveTextContent('active')
  expect(screen.getByTestId('slot-3', { includeHiddenElements: true })).toHaveTextContent('idle')
})
