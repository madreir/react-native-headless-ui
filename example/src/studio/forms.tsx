import { useState } from 'react'
import { ActivityIndicator, Keyboard, Platform, View } from 'react-native'
import { Form } from '@madreir/react-native-headless-ui/form'
import { Field } from '@madreir/react-native-headless-ui/field'
import { Checkbox } from '@madreir/react-native-headless-ui/checkbox'
import { TextArea } from '@madreir/react-native-headless-ui/text-area'
import { MaskedInput } from '@madreir/react-native-headless-ui/masked-input'
import { AsyncButton } from '@madreir/react-native-headless-ui/async-button'
import { Check, FileText } from './icons'
import { simulateRequest } from './simulate'
import { Action, CheckMark, Hint, mono, styles, Txt, useColors, useControlStyles } from './ui'

function PassengerForm() {
  const c = useColors()
  const { input } = useControlStyles()
  return (
    <Form defaultValues={{ name: '', window: false }}
      validate={({ name }) => ({ name: name.trim().length < 2 ? 'Enter at least two characters' : undefined })}
      onSubmit={async ({ name }, signal) => {
        Keyboard.dismiss()
        await simulateRequest(signal, 450)
        if (name.trim().toLowerCase() === 'guest') return { name: 'Choose a name other than Guest' }
      }}>
      {({ values, errors, text, submit, pending, reset, status, setValue }) => (
        <>
          <Field label="Passenger name" error={errors.name} style={{ gap: 7 }}
            labelStyle={[styles.title, { color: c.ink }]} errorStyle={[styles.caption, { color: c.danger }]}
            inputProps={{ ...text('name'), testID: 'passenger', style: [input, !!errors.name && { borderColor: c.danger }],
              autoCorrect: false, placeholder: 'First name', placeholderTextColor: c.faint, returnKeyType: 'done',
              onSubmitEditing: submit }} />
          <Checkbox checked={values.window} onCheckedChange={(next) => setValue('window', !!next)}
            testID="window-seat" accessibilityLabel="Window seat" style={[styles.row, { minHeight: 44 }]}>
            <CheckMark checked={values.window} /><Txt>Window seat</Txt>
          </Checkbox>
          <View style={styles.row}>
            <Action testID="passenger-reset" secondary onPress={reset}>Clear</Action>
            <Action testID="passenger-save" style={styles.flex} disabled={pending} onPress={submit}>
              {pending ? 'Saving…' : 'Save seat'}
            </Action>
          </View>
          {status === 'success' && (
            <Txt accessibilityLiveRegion="polite" tone="green">{'Saved · ' + values.name.trim() + (values.window ? ' · Window' : '')}</Txt>
          )}
        </>
      )}
    </Form>
  )
}

const note = 'Take the early train to Hakone.\nMeet at the north gate.\nWalk to the lake.\nCheck the ferry times.\nBring a jacket for the evening.\nReturn by 19:00.'
function Note() {
  const c = useColors()
  const { input } = useControlStyles()
  const [value, setValue] = useState('')
  return (
    <>
      <View style={styles.row}><FileText color={c.accent} size={19} /><Txt style={styles.title}>Itinerary notes</Txt></View>
      <TextArea accessibilityLabel="Itinerary notes" testID="notes" placeholder="Add a reminder…" placeholderTextColor={c.faint}
        minHeight={76} maxHeight={126} maxLength={240} value={value} onValueChange={setValue}
        style={[input, { paddingVertical: 11, lineHeight: 23 }]} containerStyle={{ gap: 9 }}
        renderFooter={({ remaining, scrollable }) => (
          <View style={styles.between}>
            <Hint>{scrollable ? 'Scroll to read more' : 'Grows as you type'}</Hint>
            <Hint style={styles.numeric}>{remaining + ' left'}</Hint>
          </View>
        )} />
      <Action secondary onPress={() => { Keyboard.dismiss(); setValue(value ? '' : note) }}>
        {value ? 'Clear note' : 'Insert itinerary'}
      </Action>
    </>
  )
}

function Reference() {
  const c = useColors()
  const { input } = useControlStyles()
  const [raw, setRaw] = useState('')
  return (
    <>
      <Txt style={styles.title}>Booking reference</Txt>
      <MaskedInput testID="reference" accessibilityLabel="Booking reference" inputMode="numeric"
        mask="###-###" placeholder="123-456" placeholderTextColor={c.faint}
        style={[input, { fontFamily: mono, fontSize: 24, letterSpacing: Platform.OS === 'ios' ? 0 : 4, minHeight: 60, textAlign: 'center' }]}
        value={raw} onValueChange={setRaw} />
      <View style={styles.between}>
        <Hint style={{ fontFamily: mono }}>{'Raw · ' + (raw || '—')}</Hint>
        <Hint tone={raw.length === 6 ? 'green' : 'sub'}>{raw.length === 6 ? 'Complete' : raw.length + ' of 6'}</Hint>
      </View>
    </>
  )
}

function Download() {
  const c = useColors()
  const [offline, setOffline] = useState(false)
  return (
    <>
      <View style={styles.row}>
        <View style={[styles.target, { backgroundColor: c.tint, borderRadius: 13 }]}><FileText size={22} color={c.accent} /></View>
        <View style={styles.flex}><Txt style={styles.title}>Kyoto pocket guide</Txt><Hint>Simulated download</Hint></View>
      </View>
      <AsyncButton testID="download" resetKey={Number(offline)}
        onPress={async (signal) => {
          await simulateRequest(signal, 800)
          if (offline) throw new Error('Offline')
        }}
        style={({ pending, status }) => [styles.control, {
          backgroundColor: status === 'success' ? c.mint : c.ink, opacity: pending ? 0.75 : 1,
        }]}>
        {({ status, pending }) => (
          <>
            {pending && <ActivityIndicator color={c.panel} />}
            {status === 'success' && <Check size={18} color={c.green} />}
            <Txt accessibilityLiveRegion="polite" style={[styles.title, { color: status === 'success' ? c.green : c.panel }]}>
              {{ idle: 'Download guide', pending: 'Downloading…', success: 'Saved offline', error: 'Offline · Retry' }[status]}
            </Txt>
          </>
        )}
      </AsyncButton>
      <Checkbox checked={offline} onCheckedChange={(next) => setOffline(!!next)}
        testID="offline" accessibilityLabel="Simulate offline" style={[styles.row, { minHeight: 44 }]}>
        <CheckMark checked={offline} /><Txt>Simulate offline</Txt>
      </Checkbox>
    </>
  )
}

export const forms = { form: PassengerForm, 'text-area': Note, 'masked-input': Reference, 'async-button': Download }
