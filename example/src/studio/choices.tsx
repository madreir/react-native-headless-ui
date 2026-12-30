import { useState } from 'react'
import { View, useWindowDimensions } from 'react-native'
import { Checkbox } from '@madreir/react-native-headless-ui/checkbox'
import { Radio, RadioGroup } from '@madreir/react-native-headless-ui/radio-group'
import { Switch } from '@madreir/react-native-headless-ui/switch'
import { ToggleGroup, ToggleGroupItem } from '@madreir/react-native-headless-ui/toggle-group'
import { Select } from '@madreir/react-native-headless-ui/select'
import { MultiSelect } from '@madreir/react-native-headless-ui/multi-select'
import { Rating } from '@madreir/react-native-headless-ui/rating'
import { Slider } from '@madreir/react-native-headless-ui/slider'
import { RangeSlider } from '@madreir/react-native-headless-ui/range-slider'
import type { RangeValue } from '@madreir/react-native-headless-ui/range-slider'
import { WheelPicker } from '@madreir/react-native-headless-ui/wheel-picker'
import { ChevronDown, Star } from './icons'
import { CheckMark, Hint, Option, stations, styles, Txt, useColors, useControlStyles } from './ui'

function PackingList() {
  const c = useColors()
  const items = ['Passport', 'Charger', 'Sunglasses']
  const [picked, setPicked] = useState([0])
  const all = picked.length === items.length
  return (
    <>
      <Checkbox checked={all || (picked.length ? 'mixed' : false)} testID="select-all" accessibilityLabel="Pack everything"
        onCheckedChange={(checked) => setPicked(checked ? [0, 1, 2] : [])}
        style={[styles.row, { borderBottomWidth: 1, borderColor: c.line, paddingBottom: 13, minHeight: 46 }]}>
        {({ checked }) => (
          <>
            <CheckMark checked={checked === true} mixed={checked === 'mixed'} />
            <Txt style={[styles.title, styles.flex]}>Pack everything</Txt><Hint>{picked.length} / 3</Hint>
          </>
        )}
      </Checkbox>
      <View>
        {items.map((label, index) => (
          <Checkbox key={label} checked={picked.includes(index)} style={[styles.row, { minHeight: 46 }]}
            onCheckedChange={(next) => setPicked(next ? [...picked, index] : picked.filter((i) => i !== index))}>
            {({ checked }) => (
              <>
                <CheckMark checked={!!checked} />
                <Txt tone={checked ? 'sub' : 'ink'} style={checked ? { textDecorationLine: 'line-through' } : undefined}>{label}</Txt>
              </>
            )}
          </Checkbox>
        ))}
      </View>
    </>
  )
}

export function Toggle({ label, checked, onChange, testID }: {
  label: string; checked: boolean; onChange: (value: boolean) => void; testID?: string
}) {
  const c = useColors()
  return (
    <Switch testID={testID} checked={checked} onCheckedChange={onChange} accessibilityLabel={label}
      style={[styles.between, { flexDirection: 'row-reverse', minHeight: 46 }]}
      trackStyle={{ width: 52, borderRadius: 16, padding: 3, backgroundColor: checked ? '#3655d8' : c.line }}
      thumbStyle={{ width: 25, height: 25, borderRadius: 13, backgroundColor: 'white', alignSelf: checked ? 'flex-end' : 'flex-start' }}>
      <Txt style={[styles.flex, styles.title]}>{label}</Txt>
    </Switch>
  )
}

function Alerts() {
  const [trains, setTrains] = useState(true)
  const [weather, setWeather] = useState(false)
  return (
    <>
      <Toggle label="Train reminders" testID="train-switch" checked={trains} onChange={setTrains} />
      <Toggle label="Weather alerts" checked={weather} onChange={setWeather} />
      <Hint>Notifications enabled · {Number(trains) + Number(weather)}</Hint>
    </>
  )
}

function Fare() {
  const c = useColors()
  return (
    <RadioGroup defaultValue="Reserved" accessibilityLabel="Seat preference" style={{ gap: 7 }}>
      {['Standard', 'Reserved', 'First class'].map((name, i) => (
        <Radio value={name} key={name} disabled={i === 2}
          style={({ checked, disabled }) => [styles.row, styles.option, { backgroundColor: checked ? c.tint : c.inset,
            minHeight: 57, opacity: disabled ? 0.45 : 1 }]}>
          {({ checked }) => (
            <>
              <View style={[styles.center, { width: 21, height: 21, borderRadius: 11,
                borderWidth: checked ? 6 : 1.5, borderColor: checked ? c.accent : c.faint }]} />
              <Txt style={[styles.flex, styles.title]}>{name}</Txt>
              <Hint>{['$24', '$36', 'Sold out'][i]}</Hint>
            </>
          )}
        </Radio>
      ))}
    </RadioGroup>
  )
}

export function Interests({ value, change }: { value: readonly string[]; change: (value: readonly string[]) => void }) {
  const c = useColors()
  return (
    <ToggleGroup multiple required maxSelected={3} value={value} onValueChange={change}
      style={[styles.row, { flexWrap: 'wrap', gap: 8 }]} accessibilityLabel="Interests">
      {['Nature', 'Food', 'Design', 'Shopping', 'Temples', 'Art'].map((label) => (
        <ToggleGroupItem key={label} value={label}
          style={({ selected, pressed }) => [styles.control, {
            minHeight: 44, paddingVertical: 8, borderRadius: 22,
            backgroundColor: selected ? c.ink : pressed ? c.line : c.inset,
          }]}>
          {({ selected }) => <Txt style={[styles.label, { color: selected ? c.panel : c.ink }]}>{label}</Txt>}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}

function Preferences() {
  const [picked, setPicked] = useState<readonly string[]>(['Nature', 'Art'])
  return (
    <>
      <Txt style={styles.title}>Pick up to three interests</Txt>
      <Interests value={picked} change={setPicked} />
      <Hint>{picked.join(' · ')}</Hint>
    </>
  )
}

function City() {
  const c = useColors()
  const controls = useControlStyles()
  return (
    <>
      <Txt style={styles.title}>Departure city</Txt>
      <Select testID="select-city" options={stations} accessibilityLabel="Departure city" defaultValue="Tokyo"
        triggerStyle={[styles.between, { paddingHorizontal: 15, backgroundColor: c.inset, borderRadius: 13, minHeight: 50 }]}
        renderValue={({ option }) => <><Txt>{option?.label}</Txt><ChevronDown size={18} color={c.ink} /></>}
        contentStyle={[controls.modal, { width: '90%' }]} optionStyle={controls.option} backdropStyle={styles.scrim}
        textStyle={{ color: c.ink }} cancelStyle={[styles.control, { backgroundColor: c.inset }]}
        renderOption={(item, state) => <Option {...item} selected={state.selected} />} />
    </>
  )
}

function Stops() {
  const c = useColors()
  const { input, option } = useControlStyles()
  return (
    <MultiSelect options={stations} accessibilityLabel="Destinations" defaultValue={['Kyoto']} maxSelected={3}
      searchable style={{ gap: 10 }} searchProps={{ style: input, clearStyle: styles.target, renderClear: <Txt tone="accent">Clear</Txt>,
        placeholder: 'Filter stops', placeholderTextColor: c.faint, containerStyle: { gap: 8 } }}
      optionStyle={option} renderEmpty={() => <Hint>No matching stops</Hint>}
      renderSummary={({ selected }) => <Txt style={styles.title}>Stops · {selected.length} of 3</Txt>}
      renderOption={({ label }, state) => (
        <View style={[styles.row, { opacity: state.disabled ? 0.42 : 1 }]}>
          <CheckMark checked={state.selected} /><Txt>{label}</Txt>
        </View>
      )} />
  )
}

function Stars() {
  const c = useColors()
  const [value, setValue] = useState(4)
  return (
    <>
      <Txt style={styles.title}>How was the tour?</Txt>
      <Rating testID="stars" accessibilityLabel="Tour rating" value={value} onValueChange={setValue} allowClear
        style={{ justifyContent: 'space-between' }} itemStyle={styles.target}
        renderItem={({ filled }) => <Star size={31} strokeWidth={1.6} color={filled ? '#d78606' : c.faint} fill={filled ? '#ffb733' : 'none'} />} />
      <Hint>{['Tap a star', 'Poor', 'Fair', 'Good', 'Great', 'Exceptional'][value]}</Hint>
    </>
  )
}

function useTrack(range = false) {
  const c = useColors()
  return {
    style: { marginHorizontal: 14, minHeight: 48 },
    trackStyle: { backgroundColor: c.line, borderRadius: 5, height: 7 },
    fillStyle: { backgroundColor: c.accent, borderRadius: 5 },
    thumbStyle: { borderWidth: 3, borderColor: c.accent, backgroundColor: c.panel,
      height: 28, width: 28, marginLeft: range ? 0 : -14, borderRadius: 15 },
  }
}

function Radius() {
  const [value, setValue] = useState(8)
  return (
    <>
      <View style={styles.between}><Txt style={styles.title}>Search radius</Txt><Txt tone="accent">{value} km</Txt></View>
      <Slider testID="distance" accessibilityLabel="Search radius" value={value} onValueChange={setValue} max={20} step={1} {...useTrack()} />
    </>
  )
}

function Budget() {
  const [value, setValue] = useState<RangeValue>([100, 350])
  return (
    <>
      <View style={[styles.between, { flexWrap: 'wrap' }]}>
        <Txt style={styles.title}>Per night</Txt>
        <Txt tone="accent" style={styles.numeric} numberOfLines={1} adjustsFontSizeToFit>{'$' + value[0] + ' – $' + value[1]}</Txt>
      </View>
      <RangeSlider testID="budget" value={value} onValueChange={setValue}
        max={500} step={25} minDistance={50} thumbLabels={['Minimum price', 'Maximum price']} {...useTrack(true)} />
      <Hint>Leave at least $50 between the two prices.</Hint>
    </>
  )
}

export function useWheel() {
  const c = useColors()
  const { fontScale } = useWindowDimensions()
  return {
    itemHeight: Math.max(45, Math.ceil(22 * fontScale) + 10), visibleItems: fontScale > 2 ? 3 : 5,
    indicatorStyle: { backgroundColor: c.tint, borderRadius: 12 },
    itemStyle: styles.center,
    textStyle: [styles.title, { color: c.ink }],
  }
}

function Wheel() {
  const [city, setCity] = useState('Kyoto')
  return (
    <>
      <Txt style={styles.title}>Next stop · {city}</Txt>
      <WheelPicker testID="wheel" options={stations} accessibilityLabel="Station" value={city} onValueChange={setCity}
        {...useWheel()} renderItem={({ label }, { selected, disabled }) => (
          <Txt tone={selected ? 'accent' : 'sub'} style={[selected && styles.title, disabled && { opacity: 0.4 }]}>{label}</Txt>
        )} />
    </>
  )
}

export const choices = {
  checkbox: PackingList, switch: Alerts, 'radio-group': Fare, 'toggle-group': Preferences,
  select: City, 'multi-select': Stops, rating: Stars, slider: Radius, 'range-slider': Budget, 'wheel-picker': Wheel,
}
