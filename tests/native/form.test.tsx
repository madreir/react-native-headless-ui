import { Text, TextInput } from 'react-native'
import { act, fireEvent, render, renderHook, screen } from '@testing-library/react-native'
import { Form, useForm } from '@madreir/react-native-headless-ui/form'
import { AsyncButton } from '@madreir/react-native-headless-ui/async-button'
import { PassengerForm } from '../../examples/PassengerForm'
import { Pressable } from '@madreir/react-native-headless-ui/pressable'

function pending<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason: unknown) => void
  const promise = new Promise<T>((ok, fail) => { resolve = ok; reject = fail })
  return { promise, resolve, reject }
}

test('form binds a native text field, validates on blur, surfaces server errors and clears them after editing', async () => {
  const submitted = jest.fn(async ({ name }: { name: string }) => name === 'Taken' ? { name: 'Unavailable' } : undefined)
  const invalid = jest.fn()
  await render(
    <Form defaultValues={{ name: '' }}
      validate={({ name }) => ({ name: name ? undefined : 'Required' })}
      onSubmit={submitted} onInvalid={invalid}>
      {({ text, submit, errors, status }) => (
        <>
          <TextInput accessibilityLabel="Name" {...text('name')} />
          <Text>{errors.name ?? status}</Text>
          <Pressable onPress={submit}><Text>Save</Text></Pressable>
        </>
      )}
    </Form>,
  )
  const input = screen.getByLabelText('Name')
  expect(screen.queryByText('Required')).toBeNull()
  await fireEvent(input, 'blur')
  expect(screen.getByText('Required')).toBeVisible()
  await fireEvent.press(screen.getByText('Save'))
  expect(submitted).not.toHaveBeenCalled()
  await fireEvent.changeText(input, 'Taken')
  await fireEvent.press(screen.getByText('Save'))
  expect(screen.getByText('Unavailable')).toBeVisible()
  expect(invalid.mock.calls).toEqual([[{ name: 'Required' }], [{ name: 'Unavailable' }]])
  await fireEvent.changeText(input, 'Kai')
  expect(screen.queryByText('Unavailable')).toBeNull()
  await fireEvent.press(screen.getByText('Save'))
  expect(screen.getByText('success')).toBeVisible()
})

test('a custom hierarchy composes Field, Checkbox and Form props with native inputs', async () => {
  const request = pending<void>()
  const save = jest.fn().mockResolvedValueOnce({ name: 'Already on this booking' }).mockReturnValueOnce(request.promise)
  await render(<PassengerForm save={save} />)
  const input = screen.getByLabelText('Passenger name')
  const seat = screen.getByRole('checkbox', { name: 'Window seat' })
  await fireEvent.press(screen.getByText('Save seat'))
  expect(save).not.toHaveBeenCalled()
  expect(screen.getByRole('alert')).toHaveTextContent('Enter a name')
  await fireEvent.changeText(input, 'Kai')
  await fireEvent.press(seat)
  expect(seat).toBeChecked()
  await fireEvent(input, 'submitEditing')
  expect(screen.getByRole('alert')).toHaveTextContent('Already on this booking')
  await fireEvent.changeText(input, 'Mai')
  await fireEvent.press(screen.getByText('Save seat'))
  expect(save.mock.calls[1][0]).toEqual({ name: 'Mai', windowSeat: true })
  expect(input).toBeDisabled()
  expect(seat).toBeDisabled()
  expect(screen.getByRole('button')).toBeBusy()
  await act(async () => { request.resolve(); await request.promise })
  expect(screen.getByText('Seat saved')).toBeVisible()
  expect(seat).toBeEnabled()
})

test('form batches changes, excludes duplicates and ignores late saves after reset', async () => {
  const job = pending<{ name: string }>()
  const submit = jest.fn((_values: { name: string; optIn: boolean }, _signal: AbortSignal) => job.promise)
  const { result } = await renderHook(() => useForm({ defaultValues: { name: '', optIn: false }, onSubmit: submit }))
  await act(() => {
    result.current.setValue('name', 'Lee')
    result.current.setValue('optIn', true)
    void result.current.submit()
    void result.current.submit()
  })
  expect(submit).toHaveBeenCalledTimes(1)
  expect(submit.mock.calls[0][0]).toEqual({ name: 'Lee', optIn: true })
  expect(result.current.dirty).toBe(true)
  expect(result.current.pending).toBe(true)
  await act(() => result.current.reset())
  expect(submit.mock.calls[0][1].aborted).toBe(true)
  await act(async () => { job.resolve({ name: 'Late failure' }); await job.promise })
  expect(result.current).toMatchObject({ status: 'idle', dirty: false, pending: false, errors: {}, touched: {} })
})

test('controlled drafts stay owned by the caller and replacement cancels an outstanding save', async () => {
  const job = pending<void>()
  const onSubmit = jest.fn((_values: { name: string }, _signal: AbortSignal) => job.promise)
  const onValuesChange = jest.fn()
  const { result, rerender } = await renderHook((name: string) => useForm({
    defaultValues: { name: '' }, values: { name }, onSubmit, onValuesChange,
  }), { initialProps: 'Sam' })
  await act(() => result.current.text('name').onChangeText('May'))
  expect(onValuesChange).toHaveBeenCalledWith({ name: 'May' })
  expect(result.current.values.name).toBe('Sam')
  await act(() => { void result.current.submit() })
  await rerender('Sam')
  expect(result.current.pending).toBe(true)
  await rerender('May')
  expect(onSubmit.mock.calls[0][1].aborted).toBe(true)
  await act(async () => { job.resolve(); await job.promise })
  expect(result.current.status).toBe('idle')
})

test('validation on submit stays hidden until requested and unexpected failures allow retry', async () => {
  const failed = jest.fn()
  const save = jest.fn().mockRejectedValueOnce('offline').mockResolvedValueOnce(undefined)
  const { result } = await renderHook(() => useForm({
    defaultValues: { age: 0 }, validateOn: 'submit', validate: ({ age }) => ({ age: age < 1 ? 'Positive only' : undefined }),
    onSubmit: save, onError: failed,
  }))
  await act(() => result.current.touch('age'))
  expect(result.current.errors).toEqual({})
  await act(() => result.current.submit())
  expect(result.current.errors).toEqual({ age: 'Positive only' })
  await act(() => result.current.setValue('age', 1))
  await act(() => result.current.submit())
  expect(failed).toHaveBeenCalledWith('offline')
  expect(result.current.error).toBe('offline')
  await act(() => result.current.submit())
  expect(result.current).toMatchObject({ status: 'success', error: null, valid: true })
})

test('validation reflects the current rules and translated errors after a failed submit', async () => {
  const { result, rerender } = await renderHook((message: string | undefined) => useForm({
    defaultValues: { name: '' }, validate: () => ({ name: message }), onSubmit: () => {},
  }), { initialProps: 'Required' as string | undefined })
  await act(() => result.current.submit())
  expect(result.current.errors.name).toBe('Required')
  await rerender('Обязательное поле')
  expect(result.current.errors.name).toBe('Обязательное поле')
  await rerender(undefined)
  expect(result.current.valid).toBe(true)
  expect(result.current.status).toBe('idle')
  expect(result.current.errors).toEqual({})
})

test('dynamic field names share no keys with the underlying object prototype', async () => {
  const defaults: Record<string, string> = { constructor: '', toString: '', ['__proto__']: '' }
  const { result } = await renderHook(() => useForm({
    defaultValues: defaults,
    validate: (values) => Object.fromEntries(Object.keys(values).map((name) => [name, values[name] ? undefined : 'Required'])),
    onSubmit: () => {},
  }))
  for (const name of Object.keys(defaults)) {
    expect(result.current.touched[name]).toBeUndefined()
    expect(result.current.errors[name]).toBeUndefined()
    await act(() => result.current.text(name).onBlur())
    expect(result.current.touched[name]).toBe(true)
    expect(result.current.errors[name]).toBe('Required')
    await act(() => result.current.text(name).onChangeText('Done'))
    expect(result.current.values[name]).toBe('Done')
    expect(result.current.errors[name]).toBeUndefined()
  }
  expect(result.current.valid).toBe(true)
  await act(() => result.current.reset())
  expect(result.current.touched['constructor']).toBeUndefined()
})

test('async button locks while pending, exposes failure, retries and delivers the result', async () => {
  const job = pending<string>()
  const save = jest.fn().mockImplementationOnce(() => job.promise).mockResolvedValueOnce('done')
  const success = jest.fn()
  const failure = jest.fn()
  await render(<AsyncButton onPress={save} onSuccess={success} onError={failure}>
    {({ status }) => <Text>{status}</Text>}
  </AsyncButton>)
  await fireEvent.press(screen.getByText('idle'))
  expect(screen.getByRole('button')).toBeBusy()
  expect(screen.getByRole('button')).toBeDisabled()
  await fireEvent.press(screen.getByText('pending'))
  expect(save).toHaveBeenCalledTimes(1)
  await act(async () => { job.reject('offline'); await job.promise.catch(() => {}) })
  expect(failure).toHaveBeenCalledWith('offline')
  await fireEvent.press(screen.getByText('error'))
  expect(screen.getByText('success')).toBeVisible()
  expect(success).toHaveBeenCalledWith('done')
})

test('async button reset and unmount abort pending work without leaking results', async () => {
  const job = pending<string>()
  const save = jest.fn((_signal: AbortSignal) => job.promise)
  const success = jest.fn()
  const view = (key: number) => (
    <AsyncButton onPress={save} resetKey={key} onSuccess={success}><Text>Save</Text></AsyncButton>
  )
  await render(view(1))
  await fireEvent.press(screen.getByText('Save'))
  await screen.rerender(view(2))
  expect(save.mock.calls[0][0].aborted).toBe(true)
  await fireEvent.press(screen.getByText('Save'))
  await screen.unmount()
  expect(save.mock.calls[1][0].aborted).toBe(true)
  await act(async () => { job.resolve('old'); await job.promise })
  expect(success).not.toHaveBeenCalled()
})
