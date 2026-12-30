import { useRef, useState } from 'react'
import { Platform, StyleSheet, Text, View } from 'react-native'
import { interpolate, interpolateColor, useDerivedValue, useSharedValue, withTiming } from 'react-native-reanimated'
import { AnimatedNumber } from '@madreir/react-native-headless-ui/animated-number'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@madreir/react-native-headless-ui/accordion'
import { ActionSheet } from '@madreir/react-native-headless-ui/action-sheet'
import { BottomSheet, BottomSheetScrollView } from '@madreir/react-native-headless-ui/bottom-sheet'
import type { BottomSheetMethods } from '@madreir/react-native-headless-ui/bottom-sheet'
import { Carousel } from '@madreir/react-native-headless-ui/carousel'
import type { CarouselHandle } from '@madreir/react-native-headless-ui/carousel'
import { Checkbox } from '@madreir/react-native-headless-ui/checkbox'
import type { CheckboxState } from '@madreir/react-native-headless-ui/checkbox'
import { Combobox } from '@madreir/react-native-headless-ui/combobox'
import { Dialog, DialogBackdrop, DialogClose, DialogContent } from '@madreir/react-native-headless-ui/dialog'
import { Field } from '@madreir/react-native-headless-ui/field'
import { Pressable } from '@madreir/react-native-headless-ui/pressable'
import { PressFeedback } from '@madreir/react-native-headless-ui/press-feedback'
import { Radio, RadioGroup } from '@madreir/react-native-headless-ui/radio-group'
import { useAnimatedState, useAnimatedStyle } from '@madreir/react-native-headless-ui/reanimated'
import { ReanimatedParallax, useReanimatedCarousel } from '@madreir/react-native-headless-ui/reanimated/motion'
import { Select } from '@madreir/react-native-headless-ui/select'
import { SegmentedControl, SegmentList, Segment, SegmentIndicator } from '@madreir/react-native-headless-ui/segmented-control'
import { Slider } from '@madreir/react-native-headless-ui/slider'
import { Swipeable } from '@madreir/react-native-headless-ui/swipeable'
import { Switch } from '@madreir/react-native-headless-ui/switch'
import { Tabs, TabList, Tab, TabIndicator, TabPanel } from '@madreir/react-native-headless-ui/tabs'
import { ToggleGroup, ToggleGroupItem } from '@madreir/react-native-headless-ui/toggle-group'
import type { ToggleGroupItemState } from '@madreir/react-native-headless-ui/toggle-group'

const palette = {
  ink: '#f7f4ff', muted: '#ada7bd', accent: '#d1bf79', accentInk: '#171406',
  panel: '#231e2e', lightPanel: '#322a40', border: '#52465e', overlay: '#130f1c',
}
const currency = { style: 'currency', currency: 'USD', minimumFractionDigits: 2 } as const
const colors = [
  { name: 'Orchid', color: '#c9a8d7', tone: '#3d244b' },
  { name: 'Lichen', color: '#c9cc9a', tone: '#333822' },
  { name: 'Clay', color: '#e2b3a0', tone: '#532c20' },
  { name: 'Dusk', color: '#aabddc', tone: '#242f49' },
]
const points = [120, 250] as const

function Button({ label, onPress, secondary = false }: { label: string; onPress: () => void; secondary?: boolean }) {
  return (
    <PressFeedback
      accessibilityLabel={label}
      style={({ focused, pressed }) => [
        s.button, secondary && s.secondary, (focused || pressed) && s.activeButton,
      ]}
      onPress={onPress}
    >
      <Text style={[s.buttonText, secondary && s.text]}>{label}</Text>
    </PressFeedback>
  )
}

export function NumberDemo() {
  const [cents, setCents] = useState(123450)
  const [mode, setMode] = useState('roll')
  return (
    <View style={s.numberDemo}>
      <Text style={s.kicker}>Demo balance</Text>
      <AnimatedNumber value={cents / 100} mode={mode === 'count' ? 'count' : 'roll'}
        locale="en-US" formatOptions={currency} lineHeight={62} textStyle={s.amount} />
      <View style={s.row}>
        <Button label="Subtract $18.25" onPress={() => setCents((n) => n - 1825)} secondary />
        <Button label="Add $18.25" onPress={() => setCents((n) => n + 1825)} />
      </View>
      <SegmentedControl value={mode} onValueChange={setMode} style={{ alignSelf: 'center' }}>
        <SegmentList style={s.segmentList}>
          <SegmentIndicator style={s.segmentIndicator} />
          {['roll', 'count'].map((value) => (
            <Segment key={value} value={value} style={s.segment}>
              {({ selected }) => <Text style={selected ? s.segmentSelected : s.muted}>{value === 'roll' ? 'Roll' : 'Count'}</Text>}
            </Segment>
          ))}
        </SegmentList>
      </SegmentedControl>
    </View>
  )
}

export function CarouselDemo() {
  const carousel = useRef<CarouselHandle>(null)
  const [index, setIndex] = useState(0)
  const carouselMotion = useReanimatedCarousel<(typeof colors)[number]>()
  const slide = carouselMotion.progress
  const progress = useDerivedValue(() => slide.get() / (colors.length - 1), [slide])

  return (
    <View style={s.carouselDemo}>
      <Carousel ref={carousel} animation={carouselMotion.animation} scrollRef={carouselMotion.scrollRef}
        data={colors} itemWidth={275} gap={12} onIndexChange={setIndex} accessibilityLabel="Color swatches"
        renderItem={({ item }) => (
          <View style={[s.swatch, { backgroundColor: item.color }]}>
            <ReanimatedParallax progress={progress} horizontal distance={16}>
              <Text style={[s.swatchName, { color: item.tone }]}>{item.name}</Text>
            </ReanimatedParallax>
          </View>
        )}
        renderPagination={({ scrollToIndex }) => (
          <View style={s.pagination}>
            {colors.map((swatch, position) => (
              <Pressable key={swatch.name} accessibilityLabel={swatch.name}
                accessibilityState={{ selected: position === index }}
                onPress={() => scrollToIndex(position)} style={s.dotButton}>
                <View style={[s.dot, position === index && s.dotActive]} />
              </Pressable>
            ))}
          </View>
        )}
      />
      <View style={s.row}>
        <Button label="Previous" secondary onPress={() => carousel.current?.previous()} />
        <Button label="Next" onPress={() => carousel.current?.next()} />
      </View>
    </View>
  )
}

export function ControlsDemo() {
  const [volume, setVolume] = useState(40)
  const [tab, setTab] = useState('preferences')
  const position = useSharedValue(0.4)
  const volumeMotion = useAnimatedStyle(() => ({ opacity: 0.6 + 0.4 * position.get() }), [position])
  return (
    <Tabs value={tab} onValueChange={setTab} style={s.controls}>
      <TabList style={s.tabList}>
        <TabIndicator style={s.tabIndicator} />
        <Tab value="preferences" style={s.tab}><Text style={s.text}>Preferences</Text></Tab>
        <Tab value="profile" style={s.tab}><Text style={s.text}>Profile</Text></Tab>
      </TabList>
      <TabPanel value="preferences" keepMounted style={s.controlPanel}>
        <Switch accessibilityLabel="Haptics" defaultChecked style={s.controlRow}
          trackStyle={({ checked }) => [s.toggle, checked && s.enabled]}
          thumbStyle={({ checked }) => [s.thumb, checked && s.checkedThumb]}>
          <Text style={s.text}>Haptics</Text>
        </Switch>
        <Checkbox style={s.controlRow} accessibilityLabel="Email alerts">
          {({ checked }) => (
            <>
              <View style={[s.checkbox, checked && s.enabled]}>{checked && <Text style={s.buttonText}>✓</Text>}</View>
              <Text style={s.text}>Email alerts</Text>
            </>
          )}
        </Checkbox>
        <View style={s.volume}>
          <View style={[s.controlRow, { justifyContent: 'space-between' }]}>
            <Text style={s.text}>Volume</Text><Text style={s.muted}>{volume}%</Text>
          </View>
          <Slider accessibilityLabel="Volume" value={volume} onValueChange={setVolume} step={5}
            animatedPosition={position} trackStyle={s.sliderTrack} fillStyle={[s.sliderFill, volumeMotion]} thumbStyle={s.sliderThumb} />
        </View>
      </TabPanel>
      <TabPanel value="profile" keepMounted style={s.controlPanel}>
        <Field label="Display name" labelStyle={s.text} description="This name appears on your profile."
          descriptionStyle={s.muted} inputProps={{ placeholder: 'Alex', placeholderTextColor: palette.muted, style: s.input }} />
        <RadioGroup defaultValue="public" style={s.optionRow} accessibilityLabel="Profile visibility">
          {['public', 'private'].map((value) => (
            <Radio value={value} key={value} style={s.controlRow}>
              {({ checked }) => <Text style={checked ? s.text : s.muted}>{checked ? '● ' : '○ '}{value}</Text>}
            </Radio>
          ))}
        </RadioGroup>
      </TabPanel>
    </Tabs>
  )
}

export function AnimatedCheckboxDemo() {
  const animation = useAnimatedState<CheckboxState>({ checked: false, pressed: false, focused: false, hovered: false, disabled: false })
  const { state } = animation
  const checked = useDerivedValue(() => withTiming(state.get().checked === true ? 1 : 0, { duration: 240 }), [state])
  const pressed = useDerivedValue(() => withTiming(state.get().pressed ? 1 : 0, { duration: 120 }), [state])
  const motion = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(checked.get(), [0, 1], ['#322a40', '#65552a']),
    opacity: interpolate(pressed.get(), [0, 1], [1, 0.7]),
  }), [checked, pressed])

  return (
    <View style={s.selectDemo}>
      <Checkbox accessibilityLabel="Animated email alerts" animation={animation} style={(current) => [
        s.animatedCheckbox, current.focused && s.activeButton, motion,
      ]}>
        {({ checked }) => <Text style={s.text}>Email alerts {checked === true ? 'on' : 'off'}</Text>}
      </Checkbox>
    </View>
  )
}

export function ToggleGroupDemo() {
  const [formatting, setFormatting] = useState<readonly string[]>(['Bold'])
  const itemStyle = ({ selected, focused, pressed, disabled }: ToggleGroupItemState) => [
    s.toggleItem, selected && s.enabled, (focused || pressed) && s.activeButton,
    disabled && s.disabledToggle,
  ]

  return (
    <View style={s.toggleDemo}>
      <View style={s.toggleSection}>
        <Text style={s.text}>Calendar view</Text>
        <ToggleGroup accessibilityLabel="Calendar view" defaultValue={['Week']} style={s.toggleOptions}>
          {['Day', 'Week', 'Month'].map((label) => (
            <ToggleGroupItem key={label} value={label} style={itemStyle}>
              {({ selected }) => <Text style={[s.buttonText, !selected && s.toggleText]}>{label}</Text>}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </View>
      <View style={s.toggleSection}>
        <Text style={s.text}>Text formatting</Text>
        <ToggleGroup accessibilityLabel="Text formatting" multiple value={formatting} onValueChange={setFormatting}
          style={s.toggleOptions}>
          {['Bold', 'Italic', 'Underline'].map((label) => (
            <ToggleGroupItem key={label} value={label} disabled={label === 'Underline'} style={itemStyle}>
              {({ selected }) => <Text style={[s.buttonText, !selected && s.toggleText]}>{label}</Text>}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </View>
    </View>
  )
}

const timeZones = [
  { value: 'UTC', label: 'UTC' },
  { value: 'Europe/London', label: 'London' },
  { value: 'Europe/Paris', label: 'Paris', disabled: true },
  { value: 'Europe/Berlin', label: 'Berlin' },
  { value: 'America/New_York', label: 'New York' },
  { value: 'America/Los_Angeles', label: 'Los Angeles' },
  { value: 'Asia/Tokyo', label: 'Tokyo' },
  { value: 'Australia/Sydney', label: 'Sydney' },
]

export function SelectDemo() {
  const [timeZone, setTimeZone] = useState<string | null>(null)

  return (
    <View style={s.selectDemo}>
      <Text style={s.text}>Meeting time zone</Text>
      <Select
        options={timeZones}
        value={timeZone}
        onValueChange={setTimeZone}
        accessibilityLabel="Meeting time zone"
        placeholder="Choose a time zone"
        triggerStyle={({ open, focused }) => [s.selectTrigger, (open || focused) && s.activeButton]}
        contentStyle={s.selectContent}
        backdropStyle={s.dialogBackdrop}
        optionStyle={({ selected, active, pressed, disabled }) => [
          s.selectOption, selected && s.selectOptionSelected, (active || pressed) && s.activeButton,
          disabled && s.disabledToggle,
        ]}
        cancelStyle={s.selectCancel}
        textStyle={s.text}
        renderValue={({ option }) => (
          <>
            <Text style={option ? s.text : s.muted}>{option?.label ?? 'Choose a time zone'}</Text>
            <Text aria-hidden style={s.muted}>⌄</Text>
          </>
        )}
        renderOption={(option, { selected }) => (
          <>
            <Text style={s.text}>{option.label}</Text>
            {selected ? <Text aria-hidden style={s.selectCheck}>✓</Text> : null}
          </>
        )}
      />
    </View>
  )
}

export function ComboboxDemo() {
  const [timeZone, setTimeZone] = useState<string | null>(null)

  return (
    <View style={s.selectDemo}>
      <Text style={s.text}>Search time zones</Text>
      <Combobox
        options={timeZones}
        value={timeZone}
        onValueChange={setTimeZone}
        accessibilityLabel="Search time zones"
        placeholder="Type a city"
        placeholderTextColor={palette.muted}
        inputStyle={s.comboboxInput}
        listStyle={s.comboboxList}
        optionStyle={({ selected, active, pressed, hovered, disabled }) => [
          s.selectOption, (selected || hovered) && s.selectOptionSelected,
          (active || pressed) && s.activeButton, disabled && s.disabledToggle,
        ]}
        textStyle={s.text}
      />
    </View>
  )
}

export function SheetsDemo() {
  const sheet = useRef<BottomSheetMethods>(null)
  const [open, setOpen] = useState(false)
  const [last, setLast] = useState('No action selected')
  return (
    <View style={s.sheetDemo}>
      <View style={s.sheetControls}>
        <View style={s.row}>
          <Button label="Open bottom sheet" secondary onPress={() => sheet.current?.collapse()} />
          <Button label="Open action sheet" onPress={() => setOpen(true)} />
        </View>
        <Text style={s.muted}>{last}</Text>
      </View>
      <BottomSheet ref={sheet} index={-1} snapPoints={points} enableDynamicSizing={false}
        enablePanDownToClose backgroundStyle={s.sheetBackground} handleIndicatorStyle={s.handle}>
        <BottomSheetScrollView contentContainerStyle={s.sheetContent}>
          <Text accessibilityRole="header" style={s.sheetTitle}>Library settings</Text>
          <Text style={s.muted}>Drag the handle up to expand. Scroll at the top snap point.</Text>
          {['Audio', 'Display', 'Notifications', 'Privacy', 'Appearance', 'Storage', 'Accessibility'].map((label) => (
            <Text key={label} style={s.sheetSetting}>{label}</Text>
          ))}
        </BottomSheetScrollView>
      </BottomSheet>
      <ActionSheet open={open} onOpenChange={setOpen} title="Manage demo item" cancelLabel="Cancel"
        actions={[
          { id: 'duplicate', label: 'Duplicate', onSelect: () => { setLast('Item duplicated') } },
          { id: 'archive', label: 'Archive', onSelect: () => { setLast('Item archived') } },
          { id: 'delete', label: 'Delete', destructive: true, onSelect: () => { setLast('Item deleted') } },
        ]}
        contentStyle={s.sheetContent} titleStyle={s.sheetTitle} itemStyle={s.action}
        labelStyle={({ destructive }) => [s.text, destructive && { color: '#ffa4a4' }]}
        sheetProps={{ backgroundStyle: s.sheetBackground, handleIndicatorStyle: s.handle }}
      />
    </View>
  )
}

export function OverlayDemo() {
  const [open, setOpen] = useState(false)
  const [archive, setArchive] = useState(false)
  return (
    <View style={s.overlayDemo}>
      <Accordion collapsible>
        <AccordionItem value="details" style={s.disclosure}>
          <AccordionTrigger style={s.disclosureButton}>
            {({ open: expanded }) => <Text style={s.text}>{expanded ? '−' : '+'} Motion preferences</Text>}
          </AccordionTrigger>
          <AccordionContent contentStyle={s.disclosureContent}>
            <Text style={s.muted}>Animations follow the device’s reduced motion setting.</Text>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
      <Swipeable renderRightActions={() => (
        <Pressable onPress={() => setArchive(true)} style={s.archive} pointerEvents="auto">
          <Text style={s.buttonText}>Archive</Text>
        </Pressable>
      )}>
        <View style={[s.disclosureButton, { backgroundColor: palette.panel }]}>
          <Text style={s.text}>{archive ? 'Archived' : 'Swipe left to archive'}</Text>
        </View>
      </Swipeable>
      <Button label="Open dialog" secondary onPress={() => setOpen(true)} />
      <Dialog open={open} onOpenChange={setOpen} animationType="fade">
        <DialogBackdrop style={s.dialogBackdrop} />
        <DialogContent accessibilityLabel="Keep editing?" style={s.dialog}>
          <Text style={s.sheetTitle}>Keep editing?</Text>
          <Text style={s.muted}>You can close this dialog by clicking outside it or pressing Escape.</Text>
          <DialogClose style={s.button}><Text style={s.buttonText}>Continue editing</Text></DialogClose>
        </DialogContent>
      </Dialog>
    </View>
  )
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 9 },
  numberDemo: { gap: 16, alignItems: 'center', justifyContent: 'center', flex: 1, padding: 20 },
  kicker: { color: palette.muted, fontSize: 14 },
  amount: { fontSize: 53, fontWeight: '600', color: palette.ink, letterSpacing: -2 },
  text: { color: palette.ink, fontSize: 15 },
  muted: { color: palette.muted, fontSize: 14 },
  button: { backgroundColor: palette.accent, paddingHorizontal: 15, paddingVertical: 10, borderRadius: 7, borderWidth: 1, borderColor: 'transparent' },
  secondary: { backgroundColor: palette.panel, borderColor: palette.border },
  activeButton: { borderColor: palette.ink },
  buttonText: { color: palette.accentInk, fontSize: 14, fontWeight: '600' },
  segmentList: { backgroundColor: palette.panel, padding: 3, borderRadius: 7 },
  segment: { paddingVertical: 5, paddingHorizontal: 14, minWidth: 62, alignItems: 'center' },
  segmentIndicator: { bottom: 3, height: 27, borderRadius: 5, backgroundColor: palette.lightPanel },
  segmentSelected: { color: palette.ink, fontSize: 14 },
  carouselDemo: { gap: 8, paddingVertical: 20 },
  swatch: { height: 116, borderRadius: 12, justifyContent: 'flex-end', padding: 18, overflow: 'hidden' },
  swatchName: { fontSize: 30, fontWeight: '700', letterSpacing: -0.8 },
  pagination: { flexDirection: 'row', justifyContent: 'center', marginTop: 6 },
  dotButton: { padding: 8 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: palette.border },
  dotActive: { backgroundColor: palette.accent },
  controls: { padding: 20, gap: 18 },
  tabList: { borderBottomWidth: 1, borderColor: palette.border },
  tabIndicator: { backgroundColor: palette.accent },
  tab: { paddingHorizontal: 12, paddingVertical: 9 },
  controlPanel: { gap: 12 },
  controlRow: { flexDirection: 'row', gap: 10, alignItems: 'center', minHeight: 30, alignSelf: 'stretch' },
  optionRow: { flexDirection: 'row', gap: 16 },
  toggleDemo: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignContent: 'center', gap: 24, padding: 20 },
  toggleSection: { gap: 8 },
  toggleOptions: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  toggleItem: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 6, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.panel },
  toggleText: { color: palette.ink },
  disabledToggle: { opacity: 0.45 },
  selectDemo: { padding: 20, gap: 8, justifyContent: 'center' },
  selectTrigger: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingHorizontal: 12, borderRadius: 6, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.panel },
  selectContent: { width: '86%', maxWidth: 360, maxHeight: '72%', padding: 10, borderRadius: 12, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.panel },
  selectOption: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, borderRadius: 6, borderWidth: 1, borderColor: 'transparent' },
  selectOptionSelected: { backgroundColor: palette.lightPanel },
  selectCheck: { color: palette.accent, fontSize: 15 },
  selectCancel: { alignItems: 'center', borderTopWidth: 1, borderColor: palette.border, marginTop: 8 },
  comboboxInput: { color: palette.ink, fontSize: 15, paddingHorizontal: 12, borderRadius: 6, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.panel },
  comboboxList: { marginTop: 4, borderRadius: 6, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.panel },
  toggle: { width: 39, padding: 3, borderRadius: 11, backgroundColor: palette.border },
  enabled: { backgroundColor: palette.accent },
  thumb: { width: 15, height: 15, backgroundColor: palette.ink, borderRadius: 8 },
  checkedThumb: { alignSelf: 'flex-end', backgroundColor: palette.accentInk },
  checkbox: { width: 21, height: 21, borderRadius: 4, borderWidth: 1, borderColor: palette.border, alignItems: 'center', justifyContent: 'center' },
  animatedCheckbox: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 8, borderWidth: 1, borderColor: 'transparent' },
  sliderTrack: { borderRadius: 4, height: 6, backgroundColor: palette.border, overflow: 'hidden' },
  sliderFill: { backgroundColor: palette.accent },
  sliderThumb: { width: 16, height: 16, marginLeft: -8, backgroundColor: palette.ink, borderRadius: 8 },
  volume: { paddingHorizontal: 8 },
  input: { backgroundColor: palette.panel, borderWidth: 1, borderColor: palette.border, padding: 9, marginVertical: 6, color: palette.ink, borderRadius: 6 },
  sheetDemo: { height: 280, overflow: 'hidden' },
  sheetControls: { alignItems: 'center', padding: 16, gap: 10 },
  sheetBackground: { backgroundColor: palette.panel, borderTopLeftRadius: 14, borderTopRightRadius: 14, borderWidth: 1, borderColor: palette.border },
  sheetContent: { padding: 16, gap: 10 },
  sheetTitle: { color: palette.ink, fontSize: 20, fontWeight: '600' },
  sheetSetting: { padding: 8, color: palette.ink, backgroundColor: palette.lightPanel, borderRadius: 5 },
  handle: { backgroundColor: palette.muted },
  action: { padding: 12, borderRadius: 6, backgroundColor: palette.lightPanel },
  overlayDemo: { gap: 12, padding: 20 },
  disclosure: { borderWidth: 1, borderColor: palette.border, borderRadius: 6, overflow: 'hidden' },
  disclosureButton: { padding: 12 },
  disclosureContent: { paddingHorizontal: 12, paddingBottom: 12 },
  archive: { backgroundColor: palette.accent, paddingHorizontal: 16, justifyContent: 'center' },
  dialogBackdrop: { backgroundColor: palette.overlay, opacity: 0.76 },
  dialog: { gap: 14, width: '92%', maxWidth: 380, padding: 22, backgroundColor: palette.panel, borderRadius: 12 },
})
