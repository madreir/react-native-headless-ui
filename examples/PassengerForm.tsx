import { Pressable, Text, TextInput, View } from 'react-native'
import { useCheckbox } from '@madreir/react-native-headless-ui/checkbox'
import { useField } from '@madreir/react-native-headless-ui/field'
import { useForm } from '@madreir/react-native-headless-ui/form'
import type { FormOptions } from '@madreir/react-native-headless-ui/form'

export type Passenger = { name: string; windowSeat: boolean }

// The app supplies the save function, native views, text and presentation.
export function PassengerForm({ save }: { save: FormOptions<Passenger>['onSubmit'] }) {
  const form = useForm<Passenger>({
    defaultValues: { name: '', windowSeat: false },
    validate: ({ name }) => name.trim() ? {} : { name: 'Enter a name' },
    onSubmit: save,
  })
  const submit = () => { void form.submit() }
  const name = useField({
    label: 'Passenger name',
    error: form.errors.name,
    inputProps: { ...form.text('name'), readOnly: form.pending, onSubmitEditing: submit },
  })
  const seat = useCheckbox({
    checked: form.values.windowSeat,
    onCheckedChange: (checked) => form.setValue('windowSeat', checked === true),
    disabled: form.pending,
  })

  return (
    <View style={{ gap: 8 }}>
      <Text {...name.labelProps} />
      <TextInput {...name.inputProps} style={{ minHeight: 44, borderBottomWidth: 1 }} />
      {name.invalid && <Text {...name.errorProps} />}
      <Pressable {...seat.buttonProps} accessibilityLabel="Window seat" style={{ minHeight: 44 }}>
        <Text>{seat.checked ? '☑' : '☐'} Window seat</Text>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityState={{ busy: form.pending }}
        disabled={form.pending} onPress={submit} style={{ minHeight: 44 }}>
        <Text>{form.pending ? 'Saving…' : 'Save seat'}</Text>
      </Pressable>
      {form.status === 'success' && <Text accessibilityLiveRegion="polite">Seat saved</Text>}
      {form.status === 'error' && <Text accessibilityRole="alert">Couldn’t save. Try again.</Text>}
    </View>
  )
}
