import { useState } from 'react'
import { Keyboard, View } from 'react-native'
import { Field } from '@madreir/react-native-headless-ui/field'
import { PasswordField } from '@madreir/react-native-headless-ui/password-field'
import { OtpInput } from '@madreir/react-native-headless-ui/otp-input'
import { PinPad } from '@madreir/react-native-headless-ui/pin-pad'
import { NumberField } from '@madreir/react-native-headless-ui/number-field'
import { TagsInput } from '@madreir/react-native-headless-ui/tags-input'
import { EditableText } from '@madreir/react-native-headless-ui/editable-text'
import { Combobox } from '@madreir/react-native-headless-ui/combobox'
import { Eye, EyeOff, MapPin, Minus, Pencil, Plus, X } from './icons'
import { Action, Hint, Option, SearchBox, stations, styles, Txt, useColors, useControlStyles, useStackedLayout } from './ui'

function Email() {
  const c = useColors()
  const { input } = useControlStyles()
  const [email, setEmail] = useState('')
  const invalid = !!email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  return (
    <Field style={{ gap: 8 }} label="Contact email" description="Your itinerary will go here."
      error={invalid ? 'Enter a complete email address' : undefined} errorStyle={{ color: c.danger }}
      labelStyle={[styles.title, { color: c.ink }]} descriptionStyle={[styles.caption, { color: c.sub }]}
      inputProps={{
        testID: 'email', keyboardType: 'email-address', autoCapitalize: 'none', autoCorrect: false,
        style: [input, invalid && { borderColor: c.danger }], placeholder: 'you@example.com',
        placeholderTextColor: c.faint, value: email, onChangeText: setEmail,
      }} />
  )
}

function Finder() {
  const c = useColors()
  const [query, setQuery] = useState('')
  const results = stations.filter(({ label }) => label.toLowerCase().includes(query.toLowerCase().trim()))
  return (
    <>
      <SearchBox accessibilityLabel="Find a station" onSearch={setQuery} delay={350} placeholder="Find a station"
        containerStyle={{ gap: 9, paddingLeft: 13, backgroundColor: c.inset, borderRadius: 13 }} />
      <Hint accessibilityLiveRegion="polite">{results.length === 1 ? '1 destination' : results.length + ' destinations'}</Hint>
      {results.map(({ label }) => (
        <View key={label} style={styles.row}><MapPin size={17} color={c.faint} /><Txt>{label}</Txt></View>
      ))}
    </>
  )
}

function Password() {
  const c = useColors()
  const [show, setShow] = useState(false)
  return (
    <>
      <Txt style={styles.title}>Demo password</Txt>
      <PasswordField accessibilityLabel="Demo password" testID="password"
        defaultValue="sakura-7" visible={show} onVisibleChange={setShow} hideOnBlur
        containerStyle={{ backgroundColor: c.inset, borderRadius: 13, paddingLeft: 14, paddingRight: 4 }}
        style={{ color: c.ink, fontSize: 17, minHeight: 50 }} toggleStyle={styles.target}
        renderToggle={({ visible }) => visible ? <EyeOff size={20} color={c.ink} /> : <Eye size={20} color={c.ink} />} />
      <Hint>{show ? 'Visible until the field loses focus' : 'Hidden'}</Hint>
    </>
  )
}

function Code() {
  const c = useColors()
  const [value, setValue] = useState('')
  return (
    <>
      <Txt style={styles.title}>Enter any six digits</Txt>
      <OtpInput accessibilityLabel="Verification code" testID="otp" value={value}
        onValueChange={setValue} onComplete={() => Keyboard.dismiss()} style={{ gap: 7 }}
        slotStyle={({ active, filled }) => [styles.center, styles.flex, {
          height: 54, borderRadius: 12, borderWidth: 1.5, borderColor: active ? c.accent : filled ? c.line : c.inset,
          backgroundColor: filled ? c.panel : c.inset,
        }]}
        renderSlot={({ character, active }) => <Txt style={[styles.h2, styles.numeric]}>{character || (active ? '│' : '')}</Txt>} />
      <Hint accessibilityLiveRegion="polite" tone={value.length === 6 ? 'green' : 'sub'}>
        {value.length === 6 ? 'Code complete' : value.length + ' of 6 digits'}
      </Hint>
    </>
  )
}

function Keypad() {
  const c = useColors()
  const [value, setValue] = useState('')
  return (
    <>
      <Txt style={[styles.title, { textAlign: 'center' }]}>{value.length === 4 ? 'PIN complete' : 'Choose a four-digit PIN'}</Txt>
      <PinPad value={value} onValueChange={setValue} style={{ gap: 8 }} rowStyle={{ gap: 8 }}
        renderIndicator={({ length, filled }) => (
          <View style={[styles.row, { justifyContent: 'center', marginBottom: 13 }]}>
            {Array.from({ length }, (_, i) => <View key={i} style={{ width: 13, height: 13, borderRadius: 7, backgroundColor: i < filled ? c.accent : c.line }} />)}
          </View>
        )}
        keyStyle={({ disabled, pressed }) => [styles.center, { minHeight: 52, borderRadius: 16,
          opacity: disabled ? 0.4 : 1, backgroundColor: pressed ? c.tint : c.inset }]}
        renderKey={({ key }) => <Txt style={key.length === 1 ? styles.h2 : styles.label}>{key === 'delete' ? 'Delete' : key === 'clear' ? 'Clear' : key}</Txt>} />
    </>
  )
}

export function Passengers({ count, change }: { count: number; change: (n: number) => void }) {
  const c = useColors()
  const stacked = useStackedLayout()
  return (
    <View style={stacked ? styles.stack : styles.between}>
      <View style={stacked ? undefined : styles.flex}>
        <Txt style={styles.title}>Travelers</Txt>
        <Hint>Up to 6 people</Hint>
      </View>
      <NumberField accessibilityLabel="Travelers" min={1} max={6} value={count} onValueChange={change}
        parse={(value) => /^\d+$/.test(value) ? Number(value) : null}
        style={stacked ? undefined : { width: 140 }} inputProps={{ keyboardType: 'number-pad', testID: 'count',
          style: [styles.title, styles.numeric, { textAlign: 'center', color: c.ink, minHeight: 44 }] }}
        buttonStyle={({ disabled, pressed }) => [styles.target, {
          backgroundColor: pressed ? c.line : c.inset, opacity: disabled ? 0.4 : 1,
        }]}
        renderButton={({ direction }) => direction === 'increment' ? <Plus size={19} color={c.ink} /> : <Minus size={19} color={c.ink} />} />
    </View>
  )
}

function Counter() {
  const [count, setCount] = useState(2)
  return (
    <>
      <Passengers count={count} change={setCount} />
      <View style={[styles.between, { flexWrap: 'wrap' }]}>
        <Hint>$36 per ticket</Hint>
        <Txt style={[styles.h2, styles.numeric]}>${count * 36}</Txt>
      </View>
    </>
  )
}

function Tags() {
  const c = useColors()
  const [issue, setIssue] = useState('')
  return (
    <>
      <Txt style={styles.title}>Trip interests</Txt>
      <TagsInput accessibilityLabel="Add interest" defaultValue={['Art', 'Food']} maxTags={4}
        onReject={(_, reason) => setIssue(reason === 'duplicate' ? 'Already in the list' : 'Choose up to four')}
        onValueChange={() => setIssue('')} style={{ gap: 7, alignItems: 'center' }}
        inputProps={{ placeholder: 'Type a tag…', placeholderTextColor: c.faint, testID: 'tag-entry',
          style: { color: c.ink, minHeight: 44, fontSize: 16, minWidth: 110 } }}
        tagStyle={[styles.row, styles.pill, { gap: 6, backgroundColor: c.tint, minHeight: 42, maxWidth: '100%' }]}
        renderTag={({ tag }) => (
          <><Txt tone="accent" numberOfLines={1} style={[styles.label, { flexShrink: 1 }]}>{tag}</Txt><X size={15} color={c.accent} /></>
        )} />
      <Hint tone={issue ? 'danger' : 'sub'}>{issue || 'Press return or type a comma to add a tag.'}</Hint>
    </>
  )
}

function Editable() {
  const c = useColors()
  const { input } = useControlStyles()
  return (
    <EditableText accessibilityLabel="Trip name" defaultValue="Weekend in Kyoto" style={{ gap: 12 }}
      displayStyle={[styles.between, { minHeight: 48 }]}
      renderValue={(name) => <><Txt style={[styles.h2, styles.flex]}>{name}</Txt><Pencil size={20} color={c.accent} /></>}
      inputProps={{ style: input, testID: 'trip-name', maxLength: 40 }}
      validate={(name) => name.trim() ? null : 'Give your trip a name'}
      renderError={(error) => <Hint accessibilityRole="alert" tone="danger">{error}</Hint>}
      renderActions={({ save, cancel }) => (
        <View style={styles.row}>
          <Action secondary style={styles.flex} onPress={cancel}>Cancel</Action>
          <Action style={styles.flex} onPress={save}>Save</Action>
        </View>
      )} />
  )
}

function Destination() {
  const c = useColors()
  const { input, option } = useControlStyles()
  const [value, setValue] = useState<string | null>(null)
  return (
    <>
      <Combobox accessibilityLabel="Destination" options={stations} placeholder="Search Japan" testID="destination"
        value={value} onValueChange={setValue} inputStyle={input} placeholderTextColor={c.faint}
        inputProps={{ selectTextOnFocus: true }} listStyle={{ marginTop: 8 }} optionStyle={option}
        renderEmpty={() => <Hint style={{ paddingTop: 12 }}>No matching destination</Hint>}
        renderOption={(item, state) => <Option {...item} selected={state.selected} />} />
      <Hint>{value ? 'Next stop · ' + value : 'Nara is unavailable on these dates.'}</Hint>
    </>
  )
}

export const inputs = {
  field: Email, 'search-field': Finder, 'password-field': Password, 'otp-input': Code, 'pin-pad': Keypad,
  'number-field': Counter, 'tags-input': Tags, 'editable-text': Editable, combobox: Destination,
}
