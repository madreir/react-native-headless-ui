// Each exported function is a standalone consumer example. scripts/catalog.mjs
// gathers exactly the imports the function uses for the mobile app and MCP.
import { useRef, useState } from 'react'
import { Animated, FlatList, Modal, Pressable as NativePressable, Text, TextInput, View } from 'react-native'
import { GestureDetector } from 'react-native-gesture-handler'
import Reanimated, { withTiming } from 'react-native-reanimated'
import { Field, useField } from '@madreir/react-native-headless-ui/field'
import { Form, useForm } from '@madreir/react-native-headless-ui/form'
import { TextArea } from '@madreir/react-native-headless-ui/text-area'
import { MaskedInput } from '@madreir/react-native-headless-ui/masked-input'
import { AsyncButton } from '@madreir/react-native-headless-ui/async-button'
import { ColorPicker, useColorPicker } from '@madreir/react-native-headless-ui/color-picker'
import { InfiniteList, useInfiniteList } from '@madreir/react-native-headless-ui/infinite-list'
import { SearchField } from '@madreir/react-native-headless-ui/search-field'
import { PasswordField } from '@madreir/react-native-headless-ui/password-field'
import { OtpInput } from '@madreir/react-native-headless-ui/otp-input'
import { PinPad } from '@madreir/react-native-headless-ui/pin-pad'
import { NumberField } from '@madreir/react-native-headless-ui/number-field'
import { TagsInput } from '@madreir/react-native-headless-ui/tags-input'
import { EditableText } from '@madreir/react-native-headless-ui/editable-text'
import { Combobox, useCombobox } from '@madreir/react-native-headless-ui/combobox'
import { Checkbox, useCheckbox } from '@madreir/react-native-headless-ui/checkbox'
import { Switch, useSwitch } from '@madreir/react-native-headless-ui/switch'
import { RadioGroup, useRadioGroup, Radio } from '@madreir/react-native-headless-ui/radio-group'
import { ToggleGroup, useToggleGroup, ToggleGroupItem } from '@madreir/react-native-headless-ui/toggle-group'
import { Select, useSelect } from '@madreir/react-native-headless-ui/select'
import { MultiSelect, useMultiSelect } from '@madreir/react-native-headless-ui/multi-select'
import { Rating, useRating } from '@madreir/react-native-headless-ui/rating'
import { Slider } from '@madreir/react-native-headless-ui/slider'
import { RangeSlider } from '@madreir/react-native-headless-ui/range-slider'
import { WheelPicker } from '@madreir/react-native-headless-ui/wheel-picker'
import { Calendar, useCalendar } from '@madreir/react-native-headless-ui/calendar'
import { DatePicker } from '@madreir/react-native-headless-ui/date-picker'
import { DateRangePicker } from '@madreir/react-native-headless-ui/date-range-picker'
import { TimePicker } from '@madreir/react-native-headless-ui/time-picker'
import { Dialog, useDialog, DialogContent, DialogClose, DialogBackdrop } from '@madreir/react-native-headless-ui/dialog'
import { AlertDialog } from '@madreir/react-native-headless-ui/alert-dialog'
import { Menu } from '@madreir/react-native-headless-ui/menu'
import { Popover } from '@madreir/react-native-headless-ui/popover'
import { Tooltip } from '@madreir/react-native-headless-ui/tooltip'
import { Drawer } from '@madreir/react-native-headless-ui/drawer'
import { Toast, ToastProvider, useToast } from '@madreir/react-native-headless-ui/toast'
import { BottomSheet, BottomSheetView } from '@madreir/react-native-headless-ui/bottom-sheet'
import { ActionSheet } from '@madreir/react-native-headless-ui/action-sheet'
import { Command } from '@madreir/react-native-headless-ui/command'
import { ImageViewer } from '@madreir/react-native-headless-ui/image-viewer'
import { Tabs, useTabs, Tab, TabList, TabPanel } from '@madreir/react-native-headless-ui/tabs'
import { SegmentedControl, SegmentList, Segment } from '@madreir/react-native-headless-ui/segmented-control'
import { Accordion, useAccordion, AccordionItem, AccordionTrigger, AccordionContent } from '@madreir/react-native-headless-ui/accordion'
import { Breadcrumb } from '@madreir/react-native-headless-ui/breadcrumb'
import { Pagination, usePagination } from '@madreir/react-native-headless-ui/pagination'
import { Stepper, useStepper } from '@madreir/react-native-headless-ui/stepper'
import { Carousel } from '@madreir/react-native-headless-ui/carousel'
import { CollapsibleHeader } from '@madreir/react-native-headless-ui/collapsible-header'
import { DataTable, useDataTable } from '@madreir/react-native-headless-ui/data-table'
import { Tree, useTree } from '@madreir/react-native-headless-ui/tree'
import { Avatar } from '@madreir/react-native-headless-ui/avatar'
import { Highlight } from '@madreir/react-native-headless-ui/highlight'
import { Progress } from '@madreir/react-native-headless-ui/progress'
import { Skeleton } from '@madreir/react-native-headless-ui/skeleton'
import { Countdown } from '@madreir/react-native-headless-ui/countdown'
import { Pressable } from '@madreir/react-native-headless-ui/pressable'
import { HoldToConfirm } from '@madreir/react-native-headless-ui/hold-to-confirm'
import { Swipeable } from '@madreir/react-native-headless-ui/swipeable'
import { ReorderableList } from '@madreir/react-native-headless-ui/reorderable-list'
import { SplitView } from '@madreir/react-native-headless-ui/split-view'
import { ZoomView } from '@madreir/react-native-headless-ui/zoom-view'
import { useDragToSnap } from '@madreir/react-native-headless-ui/drag-to-snap'
import { AnimatedNumber } from '@madreir/react-native-headless-ui/animated-number'
import { PressFeedback } from '@madreir/react-native-headless-ui/press-feedback'
import { Presence } from '@madreir/react-native-headless-ui/presence'
import { Collapse } from '@madreir/react-native-headless-ui/collapse'
import { Parallax } from '@madreir/react-native-headless-ui/parallax'
import { useScrollProgress } from '@madreir/react-native-headless-ui/scroll-progress'
import { Parts } from '@madreir/react-native-headless-ui/parts'
import { AnimatedParts, useAnimatedState, useAnimatedStyle } from '@madreir/react-native-headless-ui/reanimated'
import { ReanimatedDrawer } from '@madreir/react-native-headless-ui/reanimated/drawer'
import { ReanimatedPresence } from '@madreir/react-native-headless-ui/reanimated/motion'

export function FieldRecipe() {
  const [email, setEmail] = useState('')
  return (
    <Field
      label="Email"
      error={email && !email.includes('@') ? 'Enter a work email' : undefined}
      inputProps={{ value: email, onChangeText: setEmail, keyboardType: 'email-address', autoCapitalize: 'none' }}
    />
  )
}

export function FormRecipe() {
  const [saved, setSaved] = useState('')
  return (
    <Form defaultValues={{ name: '' }}
      validate={({ name }) => ({ name: name.trim() ? undefined : 'Enter a name' })}
      onSubmit={({ name }) => setSaved(name.trim())}>
      {({ text, errors, submit, pending }) => (
        <View>
          <Field label="Name" inputProps={text('name')} error={errors.name} />
          <Pressable onPress={submit} disabled={pending}><Text>Save</Text></Pressable>
          <Text accessibilityLiveRegion="polite">{saved}</Text>
        </View>
      )}
    </Form>
  )
}

export function TextAreaRecipe() {
  return (
    <TextArea accessibilityLabel="Travel notes" minHeight={64} maxHeight={140} maxLength={240}
      placeholder="Write a note" renderFooter={({ remaining }) => <Text>{remaining} left</Text>} />
  )
}

export function MaskedInputRecipe() {
  const [raw, setRaw] = useState('')
  return (
    <MaskedInput accessibilityLabel="Reference number" keyboardType="number-pad"
      mask="###-###" value={raw} onValueChange={setRaw} placeholder="123-456" />
  )
}

export function AsyncButtonRecipe() {
  return (
    <AsyncButton onPress={() => new Promise<void>((done) => setTimeout(done, 600))}>
      {({ status }) => <Text>{{ idle: 'Save', pending: 'Saving…', success: 'Saved', error: 'Retry' }[status]}</Text>}
    </AsyncButton>
  )
}

export function ColorPickerRecipe() {
  return (
    <ColorPicker defaultValue="#2358FF">
      {({ value, swatch, channel }) => (
        <View>
          <Text>{value}</Text>
          <View accessibilityRole="radiogroup" style={{ flexDirection: 'row' }}>
            {['#2358FF', '#019688', '#C44523'].map((color) => (
              <Pressable key={color} {...swatch(color, color)}
                style={{ backgroundColor: color, width: 44, height: 44, borderWidth: color === value ? 3 : 0 }} />
            ))}
          </View>
          <NumberField accessibilityLabel="Opacity" {...channel('alpha')} step={5} />
        </View>
      )}
    </ColorPicker>
  )
}

export function InfiniteListRecipe() {
  const cities = ['Tokyo', 'Kyoto', 'Osaka', 'Nara']
  return (
    <InfiniteList<string, number> keyExtractor={(item) => item} style={{ maxHeight: 180 }}
      loadPage={async ({ cursor }) => {
        const start = cursor ?? 0
        const end = start + 2
        return { items: cities.slice(start, end), nextCursor: end < cities.length ? end : null }
      }}
      autoLoadMore={false} renderItem={({ item }) => <Text>{item}</Text>}
      renderFooter={({ hasMore, loadMore }) => hasMore ? (
        <Pressable onPress={loadMore}><Text>More</Text></Pressable>
      ) : null} />
  )
}

export function SearchFieldRecipe() {
  const [query, setQuery] = useState('')
  return (
    <View>
      <SearchField accessibilityLabel="Find a trip" delay={300} onSearch={setQuery} />
      <Text>Results for {query}</Text>
    </View>
  )
}

export function PasswordFieldRecipe() {
  const [password, setPassword] = useState('')
  return (
    <PasswordField accessibilityLabel="Password" value={password} onChangeText={setPassword}
      renderToggle={({ visible }) => <Text>{visible ? 'Hide' : 'Show'}</Text>} />
  )
}

export function OtpInputRecipe() {
  const [code, setCode] = useState('')
  return (
    <OtpInput accessibilityLabel="Verification code" length={6} value={code} onValueChange={setCode}
      style={{ gap: 6 }}
      slotStyle={({ active }) => ({ borderWidth: active ? 2 : 1, flex: 1, padding: 10 })}
      renderSlot={({ character }) => <Text>{character || '·'}</Text>} />
  )
}

export function PinPadRecipe() {
  const [pin, setPin] = useState('')
  return (
    <PinPad length={4} value={pin} onValueChange={setPin} keyStyle={{ padding: 16 }}
      renderIndicator={({ filled, length }) => <Text>{'●'.repeat(filled)}{'○'.repeat(length - filled)}</Text>} />
  )
}

export function NumberFieldRecipe() {
  const [guests, setGuests] = useState(2)
  return (
    <NumberField accessibilityLabel="Guests" min={1} max={8} value={guests}
      onValueChange={setGuests} buttonStyle={{ padding: 12 }} />
  )
}

export function TagsInputRecipe() {
  const [tags, setTags] = useState<readonly string[]>(['Design'])
  return (
    <TagsInput accessibilityLabel="Topics" value={tags} onValueChange={setTags} maxTags={4}
      inputProps={{ placeholder: 'Type a tag and press Enter' }}
      renderTag={({ tag }) => <Text>{tag} ×</Text>} />
  )
}

export function EditableTextRecipe() {
  return (
    <EditableText accessibilityLabel="List name" defaultValue="Groceries"
      validate={(draft) => draft.trim() ? null : 'Choose a name'}
      renderActions={({ save, cancel }) => (
        <View>
          <Pressable onPress={save}><Text>Save</Text></Pressable>
          <Pressable onPress={cancel}><Text>Cancel</Text></Pressable>
        </View>
      )} />
  )
}

export function ComboboxRecipe() {
  const [city, setCity] = useState<string | null>(null)
  return (
    <Combobox accessibilityLabel="City" value={city} onValueChange={setCity}
      options={[{ value: 'ber', label: 'Berlin' }, { value: 'lis', label: 'Lisbon' }]} />
  )
}

export function CheckboxRecipe() {
  return (
    <Checkbox defaultChecked="mixed" accessibilityLabel="All files">
      {({ checked }) => <Text>{checked === 'mixed' ? 'Some files' : checked ? 'All files' : 'No files'}</Text>}
    </Checkbox>
  )
}

export function SwitchRecipe() {
  const [alerts, setAlerts] = useState(false)
  return (
    <Switch accessibilityLabel="Alerts" checked={alerts} onCheckedChange={setAlerts}
      trackStyle={({ checked }) => ({
        width: 48, padding: 3, borderRadius: 16, backgroundColor: checked ? '#216249' : '#687079',
        alignItems: checked ? 'flex-end' : 'flex-start',
      })}
      thumbStyle={{ width: 22, height: 22, borderRadius: 11, backgroundColor: 'white' }} />
  )
}

export function RadioGroupRecipe() {
  return (
    <RadioGroup accessibilityLabel="Size" defaultValue="Medium">
      {['Small', 'Medium', 'Large'].map((size) => (
        <Radio key={size} value={size}>
          {({ checked }) => <Text>{checked ? '●' : '○'} {size}</Text>}
        </Radio>
      ))}
    </RadioGroup>
  )
}

export function ToggleGroupRecipe() {
  return (
    <ToggleGroup multiple required maxSelected={2} defaultValue={['Bold']}>
      {['Bold', 'Italic', 'Underline'].map((name) => (
        <ToggleGroupItem key={name} value={name} style={({ selected }) => ({ borderWidth: selected ? 1 : 0 })}>
          <Text>{name}</Text>
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}

export function SelectRecipe() {
  return (
    <Select accessibilityLabel="Delivery" defaultValue="standard"
      contentStyle={{ backgroundColor: 'white', padding: 16 }}
      options={[{ value: 'standard', label: 'Standard' }, { value: 'express', label: 'Express' }]} />
  )
}

export function MultiSelectRecipe() {
  const [selected, setSelected] = useState<readonly string[]>([])
  return (
    <MultiSelect accessibilityLabel="Genres" searchable value={selected} onValueChange={setSelected}
      options={['Jazz', 'Soul', 'Folk'].map((label) => ({ label, value: label }))}
      renderOption={(option, { selected }) => <Text>{selected ? '✓ ' : ''}{option.label}</Text>} />
  )
}

export function RatingRecipe() {
  return (
    <Rating accessibilityLabel="Rate your stay" defaultValue={3} allowClear
      renderItem={({ filled }) => <Text style={{ fontSize: 28 }}>{filled ? '★' : '☆'}</Text>} />
  )
}

export function SliderRecipe() {
  const [volume, setVolume] = useState(40)
  return (
    <Slider accessibilityLabel="Volume" value={volume} onValueChange={setVolume} step={5}
      trackStyle={{ backgroundColor: '#ddd' }} fillStyle={{ backgroundColor: '#132c42' }}
      thumbStyle={{ backgroundColor: '#132c42', width: 20, height: 20, marginLeft: -10, borderRadius: 10 }} />
  )
}

export function RangeSliderRecipe() {
  const [price, setPrice] = useState<readonly [number, number]>([25, 70])
  return (
    <RangeSlider thumbLabels={['Lowest price', 'Highest price']} minDistance={10}
      step={5} value={price} onValueChange={setPrice}
      trackStyle={{ backgroundColor: '#ddd' }} fillStyle={{ backgroundColor: '#2954ff' }}
      thumbStyle={{ width: 20, height: 20, borderRadius: 10, backgroundColor: '#2954ff' }} />
  )
}

export function WheelPickerRecipe() {
  return (
    <WheelPicker accessibilityLabel="Size" defaultValue="M"
      options={['XS', 'S', 'M', 'L', 'XL'].map((size) => ({ value: size, label: size }))}
      renderItem={(item, { selected }) => <Text style={{ opacity: selected ? 1 : 0.6 }}>{item.label}</Text>} />
  )
}

export function CalendarRecipe() {
  const [date, setDate] = useState<string | null>(null)
  return (
    <Calendar locale="en-GB" value={date} onValueChange={setDate}
      dayStyle={({ selected }) => ({ paddingVertical: 12, borderWidth: selected ? 1 : 0 })} />
  )
}

export function DatePickerRecipe() {
  const [arrival, setArrival] = useState<string | null>(null)
  return (
    <DatePicker accessibilityLabel="Arrival" placeholder="Choose arrival" value={arrival}
      onValueChange={setArrival} contentStyle={{ width: '90%', backgroundColor: 'white', padding: 16 }}
      calendarProps={{ dayStyle: ({ selected }) => ({ minHeight: 40, borderWidth: selected ? 1 : 0 }) }} />
  )
}

export function DateRangePickerRecipe() {
  return (
    <DateRangePicker minDays={2} maxDays={14}
      renderSummary={({ value }) => <Text>{value?.start ?? 'From'} — {value?.end ?? 'To'}</Text>}
      dayStyle={({ start, end, between }) => ({
        borderWidth: start || end ? 1 : 0, backgroundColor: between ? '#d9f3ea' : undefined,
      })} />
  )
}

export function TimePickerRecipe() {
  const [time, setTime] = useState('08:15')
  return (
    <TimePicker value={time} onValueChange={setTime} minuteStep={15} hour12
      wheelProps={{ visibleItems: 3, indicatorStyle: { borderWidth: 1 } }} />
  )
}

export function DialogRecipe() {
  return (
    <Dialog trigger={<Text>Read details</Text>}>
      <DialogBackdrop style={{ backgroundColor: '#0006' }} />
      <DialogContent style={{ padding: 20, backgroundColor: 'white' }}>
        <Text>Free cancellation until Monday.</Text>
        <DialogClose><Text>Done</Text></DialogClose>
      </DialogContent>
    </Dialog>
  )
}

export function AlertDialogRecipe() {
  const [saved, setSaved] = useState(false)
  return (
    <AlertDialog title="Save changes?" trigger={<Text>{saved ? 'Saved' : 'Save'}</Text>}
      contentStyle={{ backgroundColor: 'white', padding: 16 }} onConfirm={() => setSaved(true)} />
  )
}

export function MenuRecipe() {
  const [pinned, setPinned] = useState(false)
  return (
    <Menu trigger={<Text>Actions</Text>} contentStyle={{ backgroundColor: 'white' }} itemStyle={{ padding: 12 }}
      items={[
        { id: 'pin', label: 'Pin', checked: pinned, onSelect: () => setPinned(!pinned) },
        { id: 'archive', label: 'Archive', disabled: true },
      ]}
      renderItem={(item, state) => <Text>{state.checked ? '✓ ' : ''}{item.label}</Text>} />
  )
}

export function PopoverRecipe() {
  return (
    <Popover trigger={<Text>More options</Text>} align="start" contentStyle={{ backgroundColor: 'white', padding: 12 }}>
      {({ close }) => <Pressable onPress={close}><Text>Done</Text></Pressable>}
    </Popover>
  )
}

export function TooltipRecipe() {
  return (
    <Tooltip label="Your seat is reserved for 10 minutes" openOn="press"
      trigger={<Text>Why a timer?</Text>} contentStyle={{ backgroundColor: 'white', padding: 8 }} />
  )
}

export function DrawerRecipe() {
  const [open, setOpen] = useState(false)
  return (
    <View>
      <Pressable onPress={() => setOpen(true)}><Text>Show navigation</Text></Pressable>
      <Drawer open={open} onOpenChange={setOpen} width="75%" style={{ backgroundColor: 'white', paddingTop: 64 }}>
        {({ close }) => <Pressable onPress={close}><Text>Back to inbox</Text></Pressable>}
      </Drawer>
    </View>
  )
}

export function ToastRecipe() {
  function Save() {
    const toast = useToast()
    return <Pressable onPress={() => toast.show('Saved')}><Text>Save</Text></Pressable>
  }
  return (
    <ToastProvider viewportStyle={{ bottom: 24 }}
      renderToast={({ title, dismiss }) => <Pressable onPress={dismiss}><Text>{title}</Text></Pressable>}>
      <View style={{ flex: 1 }}><Save /></View>
    </ToastProvider>
  )
}

export function BottomSheetRecipe() {
  return (
    <View style={{ flex: 1 }}>
      <BottomSheet snapPoints={[180, '80%']} enableDynamicSizing={false} backgroundStyle={{ backgroundColor: 'white' }}>
        <BottomSheetView><Text>Drag up for details</Text></BottomSheetView>
      </BottomSheet>
    </View>
  )
}

export function ActionSheetRecipe() {
  const [open, setOpen] = useState(false)
  const [archived, setArchived] = useState(false)
  return (
    <View>
      <Pressable onPress={() => setOpen(true)}><Text>{archived ? 'Archived' : 'Options'}</Text></Pressable>
      <ActionSheet open={open} onOpenChange={setOpen} cancelLabel="Cancel"
        actions={[{ id: 'archive', label: 'Archive', onSelect: () => setArchived(true) }]}
        itemStyle={{ padding: 16 }} contentStyle={{ backgroundColor: 'white' }} />
    </View>
  )
}

export function CommandRecipe() {
  const [destination, setDestination] = useState('')
  return (
    <View>
      <Command accessibilityLabel="Go to" onSelect={(item) => setDestination(item.id)}
        items={[{ id: 'inbox', label: 'Inbox', keywords: ['messages'] }, { id: 'drafts', label: 'Drafts' }]}
        renderEmpty={() => <Text>Nothing found</Text>} />
      <Text>{destination}</Text>
    </View>
  )
}

export function ImageViewerRecipe() {
  const [open, setOpen] = useState(false)
  return (
    <View>
      <Pressable onPress={() => setOpen(true)}><Text>View swatches</Text></Pressable>
      <ImageViewer open={open} onOpenChange={setOpen} style={{ backgroundColor: 'white', paddingVertical: 56 }}
        images={[{ id: 'lime', label: 'Lime', color: '#b3fa5a' }, { id: 'sky', label: 'Sky', color: '#a3caff' }]}
        renderImage={(item) => <View style={{ flex: 1, backgroundColor: item.color }} />} />
    </View>
  )
}

export function TabsRecipe() {
  return (
    <Tabs defaultValue="map">
      <TabList>
        <Tab value="map"><Text>Map</Text></Tab>
        <Tab value="list"><Text>List</Text></Tab>
      </TabList>
      <TabPanel value="map"><Text>Explore nearby</Text></TabPanel>
      <TabPanel value="list"><Text>Saved places</Text></TabPanel>
    </Tabs>
  )
}

export function SegmentedControlRecipe() {
  return (
    <SegmentedControl defaultValue="Month">
      <SegmentList>
        {['Day', 'Week', 'Month'].map((value) => (
          <Segment key={value} value={value} style={({ selected }) => ({ borderWidth: selected ? 1 : 0 })}>
            <Text>{value}</Text>
          </Segment>
        ))}
      </SegmentList>
    </SegmentedControl>
  )
}

export function AccordionRecipe() {
  return (
    <Accordion>
      <AccordionItem value="delivery">
        <AccordionTrigger>{({ open }) => <Text>Delivery {open ? '−' : '+'}</Text>}</AccordionTrigger>
        <AccordionContent><Text>Arrives in 3–5 days.</Text></AccordionContent>
      </AccordionItem>
    </Accordion>
  )
}

export function BreadcrumbRecipe() {
  const [path, setPath] = useState(['Home', 'Books', 'Fiction', 'New'])
  return (
    <Breadcrumb maxItems={3} items={path.map((label) => ({ id: label, label }))}
      onSelect={(_, index) => setPath(path.slice(0, index + 1))} />
  )
}

export function PaginationRecipe() {
  const [page, setPage] = useState(1)
  return (
    <Pagination count={24} page={page} onPageChange={setPage}
      itemStyle={({ selected }) => ({ padding: 10, borderWidth: selected ? 1 : 0 })} />
  )
}

export function StepperRecipe() {
  return (
    <Stepper steps={[{ value: 'cart', label: 'Cart' }, { value: 'pay', label: 'Payment' }]}>
      {({ step, next, previous, last }) => (
        <View>
          <Text>{step.label}</Text>
          <Pressable onPress={last ? previous : next}><Text>{last ? 'Back' : 'Continue'}</Text></Pressable>
        </View>
      )}
    </Stepper>
  )
}

export function CarouselRecipe() {
  return (
    <Carousel data={['First', 'Second', 'Third']} loop gap={12} itemWidth={260}
      renderItem={({ item, active }) => <Text style={{ padding: 28, opacity: active ? 1 : 0.6 }}>{item}</Text>} />
  )
}

export function CollapsibleHeaderRecipe() {
  return (
    <CollapsibleHeader height={160} collapsedHeight={56}
      headerStyle={{ backgroundColor: 'white', justifyContent: 'flex-end', padding: 12 }}
      renderHeader={() => <Text>Playlist</Text>}>
      {Array.from({ length: 60 }, (_, i) => <Text key={i} style={{ padding: 12 }}>Track {i + 1}</Text>)}
    </CollapsibleHeader>
  )
}

export function DataTableRecipe() {
  const rows = [{ name: 'Tea', price: 4 }, { name: 'Coffee', price: 3 }]
  return (
    <DataTable rows={rows} keyExtractor={(row) => row.name}
      columns={[
        { id: 'name', label: 'Drink', renderCell: (row) => <Text>{row.name}</Text> },
        { id: 'price', label: 'Price', compare: (a, b) => a.price - b.price, renderCell: (row) => <Text>{row.price}</Text> },
      ]} />
  )
}

export function TreeRecipe() {
  return (
    <Tree defaultExpanded={['music']} items={[
      { id: 'music', label: 'Music', children: [{ id: 'albums', label: 'Albums' }] },
    ]} renderItem={(item, state) => <Text>{state.expanded ? '− ' : state.branch ? '+ ' : ''}{item.label}</Text>} />
  )
}

export function AvatarRecipe() {
  return (
    <Avatar name="Sam Rivera" style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}
      renderFallback={({ initials }) => <Text>{initials}</Text>} />
  )
}

export function HighlightRecipe() {
  return <Highlight text="São Paulo, Brazil" query="sao" matchStyle={{ fontWeight: '700' }} />
}

export function ProgressRecipe() {
  return (
    <Progress accessibilityLabel="Upload" value={64} style={{ height: 6, backgroundColor: '#d8dfe8' }}
      fillStyle={{ height: '100%', backgroundColor: '#2855df' }} />
  )
}

export function SkeletonRecipe() {
  const [loading, setLoading] = useState(true)
  return (
    <Pressable onPress={() => setLoading(!loading)}>
      <Skeleton loading={loading} placeholderStyle={{ backgroundColor: '#ddd' }}>
        <Text>Ready</Text>
      </Skeleton>
    </Pressable>
  )
}

export function CountdownRecipe() {
  return (
    <Countdown duration={30000}>
      {({ seconds, finished, reset }) => (
        <Pressable disabled={!finished} onPress={() => reset()}>
          <Text>{finished ? 'Resend code' : 'Wait ' + seconds + ' seconds'}</Text>
        </Pressable>
      )}
    </Countdown>
  )
}

export function PressableRecipe() {
  const [count, setCount] = useState(0)
  return (
    <Pressable onPress={() => setCount(count + 1)} style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1, padding: 16 })}>
      <Text>Pressed {count} times</Text>
    </Pressable>
  )
}

export function HoldToConfirmRecipe() {
  const [done, setDone] = useState(false)
  return (
    <HoldToConfirm duration={1000} onConfirm={() => setDone(true)}>
      {({ progress }) => (
        <View>
          <Text>{done ? 'Confirmed' : 'Hold to confirm'}</Text>
          <Animated.View style={{ height: 3, backgroundColor: '#213', transform: [{ scaleX: progress }] }} />
        </View>
      )}
    </HoldToConfirm>
  )
}

export function SwipeableRecipe() {
  const [saved, setSaved] = useState(false)
  return (
    <Swipeable renderRightActions={(_, __, methods) => (
      <Pressable onPress={() => { setSaved(true); methods.close() }}><Text>Save</Text></Pressable>
    )}>
      <View style={{ padding: 20, backgroundColor: 'white' }}><Text>{saved ? 'Saved' : 'Swipe left'}</Text></View>
    </Swipeable>
  )
}

export function ReorderableListRecipe() {
  const [items, setItems] = useState<readonly string[]>(['Milk', 'Bread', 'Peaches'])
  return (
    <ReorderableList data={items} onReorder={setItems} itemHeight={52}
      keyExtractor={(item) => item} itemLabel={(item) => item}
      renderItem={(item) => <Text style={{ padding: 12 }}>{item}</Text>} />
  )
}

export function SplitViewRecipe() {
  return (
    <SplitView style={{ height: 150 }} minFirst={60} minSecond={80}
      first={<Text>Folders</Text>} second={<Text>Messages</Text>}
      renderHandle={() => <View style={{ height: '100%', width: 2, backgroundColor: '#777' }} />} />
  )
}

export function ZoomViewRecipe() {
  return (
    <ZoomView accessibilityLabel="Map" style={{ height: 240 }} maxScale={3}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <Text>Double-tap or pinch</Text>
      </View>
    </ZoomView>
  )
}

export function DragToSnapRecipe() {
  const { gesture, animatedStyle } = useDragToSnap({ points: [0, 100, 200] })
  return (
    <GestureDetector gesture={gesture}>
      <Reanimated.View style={[{ width: 44, height: 44, backgroundColor: '#3953dd' }, animatedStyle]} />
    </GestureDetector>
  )
}

export function AnimatedNumberRecipe() {
  const [total, setTotal] = useState(10)
  return (
    <Pressable onPress={() => setTotal(total + 5)}>
      <AnimatedNumber value={total} mode="roll" locale="en-US"
        formatOptions={{ style: 'currency', currency: 'USD' }} />
    </Pressable>
  )
}

export function PressFeedbackRecipe() {
  const [saved, setSaved] = useState(false)
  return (
    <PressFeedback pressedScale={0.92} onPress={() => setSaved(!saved)}>
      <Text>{saved ? 'Saved' : 'Save trip'}</Text>
    </PressFeedback>
  )
}

export function PresenceRecipe() {
  const [visible, setVisible] = useState(true)
  return (
    <View>
      <Pressable onPress={() => setVisible(!visible)}><Text>Toggle</Text></Pressable>
      <Presence visible={visible} fromTranslateY={8}><Text>Welcome back</Text></Presence>
    </View>
  )
}

export function CollapseRecipe() {
  const [open, setOpen] = useState(false)
  return (
    <View>
      <Pressable onPress={() => setOpen(!open)} accessibilityState={{ expanded: open }}><Text>Details</Text></Pressable>
      <Collapse open={open}><Text>Open from 9 am to 5 pm</Text></Collapse>
    </View>
  )
}

export function ParallaxRecipe() {
  const progress = useRef(new Animated.Value(0)).current
  return (
    <Pressable onPress={() => {
      progress.setValue(0)
      Animated.timing(progress, { toValue: 1, duration: 500, useNativeDriver: true }).start()
    }}>
      <Parallax progress={progress} distance={24}><Text>Move layer</Text></Parallax>
    </Pressable>
  )
}

export function ScrollProgressRecipe() {
  const { scrollProps, progress } = useScrollProgress(true)
  return (
    <View>
      <Animated.ScrollView horizontal {...scrollProps}>
        {['First', 'Second', 'Third'].map((name) => <Text key={name} style={{ width: 280 }}>{name}</Text>)}
      </Animated.ScrollView>
      <Animated.View style={{ height: 3, backgroundColor: '#2954ff', transform: [{ scaleX: progress }] }} />
    </View>
  )
}

export function PartsRecipe() {
  return (
    <Parts styles={{ 'Rating.item': { padding: 8 }, 'Rating.label': { fontSize: 28, color: '#3953dd' } }}>
      <Rating accessibilityLabel="Comfort" defaultValue={3} />
    </Parts>
  )
}

export function ReanimatedRecipe() {
  const animation = useAnimatedState({ pressed: false, disabled: false, focused: false, hovered: false })
  const { state } = animation
  const style = useAnimatedStyle(() => {
    'worklet'
    return { transform: [{ scale: withTiming(state.get().pressed ? 0.85 : 1) }] }
  })
  return (
    <AnimatedParts styles={{ 'Pressable.root': style }}>
      <Pressable animation={animation}><Text>Hold me</Text></Pressable>
    </AnimatedParts>
  )
}

export function ReanimatedDrawerRecipe() {
  const [open, setOpen] = useState(false)
  return (
    <View>
      <Pressable onPress={() => setOpen(true)}><Text>Open navigation</Text></Pressable>
      <ReanimatedDrawer open={open} onOpenChange={setOpen} style={{ backgroundColor: 'white', padding: 48 }}>
        {({ close }) => <Pressable onPress={close}><Text>Close navigation</Text></Pressable>}
      </ReanimatedDrawer>
    </View>
  )
}

export function ReanimatedMotionRecipe() {
  const [shown, setShown] = useState(false)
  return (
    <View>
      <Pressable onPress={() => setShown(!shown)}><Text>Toggle</Text></Pressable>
      <ReanimatedPresence visible={shown} fromScale={0.94}><Text>Added to favorites</Text></ReanimatedPresence>
    </View>
  )
}

// Each hook example uses only React Native host components.
export function FieldHookRecipe() {
  const [name, setName] = useState('')
  const field = useField({
    label: 'Passenger name', description: 'As it appears on your ticket',
    error: name && !name.trim() ? 'Enter a name' : undefined,
    inputProps: { value: name, onChangeText: setName, autoCapitalize: 'words' },
  })
  return (
    <View>
      <Text {...field.labelProps} />
      <TextInput {...field.inputProps} style={{ borderWidth: field.focused ? 2 : 1, padding: 12 }} />
      <Text {...field.descriptionProps} />
      {field.invalid && <Text {...field.errorProps} />}
    </View>
  )
}

export function CheckboxHookRecipe() {
  const box = useCheckbox({ defaultChecked: 'mixed' })
  const mark = box.checked === 'mixed' ? '−' : box.checked ? '✓' : '○'
  return (
    <NativePressable {...box.buttonProps} accessibilityLabel="All cities" style={{ padding: 14 }}>
      <Text>{mark} All cities</Text>
    </NativePressable>
  )
}

export function SwitchHookRecipe() {
  const alerts = useSwitch({ defaultChecked: true })
  return (
    <NativePressable {...alerts.buttonProps} accessibilityLabel="Fare alerts" style={{ padding: 14 }}>
      <Text>Fare alerts · {alerts.checked ? 'On' : 'Off'}</Text>
    </NativePressable>
  )
}

export function RadioGroupHookRecipe() {
  const group = useRadioGroup({ defaultValue: 'Window' })
  return (
    <View {...group.groupProps}>
      {['Window', 'Aisle'].map((seat) => (
        <NativePressable key={seat} {...group.itemProps(seat)} style={{ padding: 14 }}>
          <Text>{seat === group.value ? '◉' : '○'} {seat}</Text>
        </NativePressable>
      ))}
    </View>
  )
}

export function ToggleGroupHookRecipe() {
  const filters = useToggleGroup({ multiple: true, maxSelected: 2 })
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
      {['Rail', 'Ferry', 'Bus'].map((mode) => {
        const button = filters.itemProps(mode)
        return (
          <NativePressable key={mode} {...button} style={{ padding: 14, opacity: button.disabled ? 0.5 : 1 }}>
            <Text>{filters.value.includes(mode) ? '✓ ' : ''}{mode}</Text>
          </NativePressable>
        )
      })}
    </View>
  )
}

export function RatingHookRecipe() {
  const rating = useRating({ accessibilityLabel: 'Trip rating', defaultValue: 3, allowClear: true })
  return (
    <View {...rating.rootProps} style={{ flexDirection: 'row' }}>
      {Array.from({ length: rating.max }, (_, i) => (
        <NativePressable key={i} {...rating.itemProps(i + 1)} style={{ padding: 14 }}>
          <Text>{i < rating.value ? '●' : '○'}</Text>
        </NativePressable>
      ))}
    </View>
  )
}

export function DialogHookRecipe() {
  const dialog = useDialog()
  return (
    <>
      <NativePressable {...dialog.triggerProps}><Text>Show ticket</Text></NativePressable>
      <Modal {...dialog.modalProps} transparent={false} presentationStyle="pageSheet">
        <View {...dialog.contentProps} style={{ padding: 28 }}>
          <Text accessibilityRole="header">Kyoto · Seat 8A</Text>
          <NativePressable accessibilityRole="button" onPress={dialog.close} style={{ paddingVertical: 16 }}>
            <Text>Close ticket</Text>
          </NativePressable>
        </View>
      </Modal>
    </>
  )
}

export function TabsHookRecipe() {
  const tabs = useTabs({ defaultValue: 'Today' })
  return (
    <View>
      <View {...tabs.listProps} style={{ flexDirection: 'row' }}>
        {['Today', 'Tomorrow'].map((day) => (
          <NativePressable key={day} {...tabs.tabProps(day)} style={{ padding: 14 }}>
            <Text>{day}{tabs.value === day ? ' ✓' : ''}</Text>
          </NativePressable>
        ))}
      </View>
      <View {...tabs.panelProps('Today')}><Text>Visit the lake</Text></View>
      <View {...tabs.panelProps('Tomorrow')}><Text>Take the train</Text></View>
    </View>
  )
}

export function AccordionHookRecipe() {
  const details = useAccordion({ multiple: true })
  return (
    <View>
      {['Tickets', 'Luggage'].map((item) => (
        <View key={item}>
          <NativePressable {...details.triggerProps(item)} style={{ paddingVertical: 14 }}>
            <Text>{details.isOpen(item) ? '−' : '+'} {item}</Text>
          </NativePressable>
          {details.isOpen(item) && <Text>{item === 'Tickets' ? 'Two adults' : 'One bag'}</Text>}
        </View>
      ))}
    </View>
  )
}

export function PaginationHookRecipe() {
  const pages = usePagination({ count: 15, defaultPage: 3 })
  const { previousProps, nextProps } = pages
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      <NativePressable {...previousProps} style={{ padding: 14, opacity: previousProps.disabled ? 0.5 : 1 }}>
        <Text>Previous</Text>
      </NativePressable>
      <Text accessibilityLiveRegion="polite">{pages.page} / {pages.count}</Text>
      <NativePressable {...nextProps} style={{ padding: 14, opacity: nextProps.disabled ? 0.5 : 1 }}>
        <Text>Next</Text>
      </NativePressable>
    </View>
  )
}

export function FormHookRecipe() {
  const [saved, setSaved] = useState('')
  const form = useForm({
    defaultValues: { name: '' },
    validate: ({ name }) => ({ name: name.trim() ? undefined : 'Enter a name' }),
    onSubmit: ({ name }) => setSaved(name.trim()),
  })
  return (
    <View>
      <TextInput accessibilityLabel="Name" {...form.text('name')} />
      {form.errors.name && <Text accessibilityRole="alert">{form.errors.name}</Text>}
      <NativePressable accessibilityRole="button" disabled={form.pending} onPress={form.submit}>
        <Text>Save</Text>
      </NativePressable>
      <Text>{saved}</Text>
    </View>
  )
}

export function SelectHookRecipe() {
  const options = [{ label: 'Standard', value: 's' }, { label: 'Express', value: 'e' }]
  const delivery = useSelect({ options, accessibilityLabel: 'Delivery', defaultValue: 's' })
  return (
    <View>
      <NativePressable {...delivery.triggerProps}>
        <Text>Delivery · {delivery.label}</Text>
      </NativePressable>
      {delivery.open && (
        <View accessibilityRole="radiogroup" onAccessibilityEscape={delivery.close}>
          {options.map((item) => (
            <NativePressable key={item.value} {...delivery.optionProps(item)}>
              <Text>{item.label}{item.value === delivery.value ? ' ✓' : ''}</Text>
            </NativePressable>
          ))}
          <NativePressable accessibilityRole="button" onPress={delivery.close}><Text>Cancel</Text></NativePressable>
        </View>
      )}
    </View>
  )
}

export function MultiSelectHookRecipe() {
  const stops = useMultiSelect({
    accessibilityLabel: 'Find stops', maxSelected: 2,
    options: ['Kyoto', 'Tokyo', 'Osaka'].map((city) => ({ value: city, label: city })),
  })
  return (
    <View>
      <TextInput {...stops.inputProps} placeholder="Find stops" />
      <Text>{stops.value.length} of 2 selected</Text>
      <FlatList
        data={stops.rows} extraData={stops.value} keyExtractor={(item) => item.value}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item }) => (
          <NativePressable {...stops.optionProps(item)}>
            <Text>{stops.value.includes(item.value) ? '✓ ' : ''}{item.label}</Text>
          </NativePressable>
        )}
      />
      <NativePressable accessibilityRole="button" onPress={stops.clear}><Text>Clear stops</Text></NativePressable>
    </View>
  )
}

export function ComboboxHookRecipe() {
  const cities = useCombobox({
    accessibilityLabel: 'City',
    options: [{ label: 'Paris', value: 'PAR' }, { label: 'Prague', value: 'PRG' }],
  })
  return (
    <View>
      <TextInput {...cities.inputProps} placeholder="Find a city" />
      {cities.empty && <Text accessibilityLiveRegion="polite">No matching cities</Text>}
      <FlatList
        data={cities.rows} extraData={cities.value} keyExtractor={(item) => item.value}
        keyboardShouldPersistTaps="handled" accessibilityRole="radiogroup"
        renderItem={({ item }) => (
          <NativePressable {...cities.optionProps(item)}>
            <Text>{item.label}{item.value === cities.value ? ' ✓' : ''}</Text>
          </NativePressable>
        )}
      />
    </View>
  )
}

export function CalendarHookRecipe() {
  const calendar = useCalendar({ fixedWeeks: true })
  const { header } = calendar
  return (
    <View>
      <NativePressable accessibilityRole="button" disabled={!header.canPrevious} onPress={header.previous}>
        <Text>Previous month</Text>
      </NativePressable>
      <Text accessibilityRole="header">{header.label}</Text>
      <NativePressable accessibilityRole="button" disabled={!header.canNext} onPress={header.next}>
        <Text>Next month</Text>
      </NativePressable>
      <View style={{ flexDirection: 'row' }}>
        {calendar.weekdays.map((label, i) => <Text key={i} style={{ flex: 1 }}>{label}</Text>)}
      </View>
      {calendar.weeks.map((week, row) => (
        <View key={row} style={{ flexDirection: 'row' }}>
          {week.map((day, col) => day ? (
            <NativePressable key={day.date} {...calendar.dayProps(day)} style={{ flex: 1, minHeight: 44 }}>
              <Text>{day.day}{day.selected ? ' ✓' : ''}</Text>
            </NativePressable>
          ) : <View key={col} style={{ flex: 1 }} />)}
        </View>
      ))}
    </View>
  )
}

export function StepperHookRecipe() {
  const steps = [{ label: 'Cart', value: 'cart' }, { label: 'Payment', value: 'pay' }]
  const flow = useStepper({ steps })
  if (!flow) return null
  return (
    <View>
      <Text accessibilityLiveRegion="polite">Step {flow.index + 1} · {flow.step.label}</Text>
      {steps.map((step) => (
        <NativePressable key={step.value} {...flow.stepProps(step)}>
          <Text>{step.label}</Text>
        </NativePressable>
      ))}
      <NativePressable accessibilityRole="button" disabled={flow.pending || flow.last} onPress={flow.next}>
        <Text>Continue</Text>
      </NativePressable>
    </View>
  )
}

export function ColorPickerHookRecipe() {
  const color = useColorPicker({ defaultValue: '#3255D8' })
  return (
    <View accessibilityRole="radiogroup">
      {['#3255D8', '#187762', '#8054C4'].map((hex) => (
        <NativePressable key={hex} {...color.swatch(hex, hex)}>
          <Text>{hex}{color.value === hex ? ' ✓' : ''}</Text>
        </NativePressable>
      ))}
    </View>
  )
}

export function DataTableHookRecipe() {
  const price = { id: 'price', label: 'Price', compare: (a: number, b: number) => a - b }
  const table = useDataTable({
    rows: [25, 10, 47], columns: [price], keyExtractor: String, selectable: 'multiple',
  })
  return (
    <FlatList
      data={table.rows} extraData={table.selection} keyExtractor={String}
      ListHeaderComponent={
        <NativePressable {...table.headerProps(price)}>
          <Text>Price {table.sort?.direction}</Text>
        </NativePressable>
      }
      renderItem={({ item }) => (
        <NativePressable {...table.rowProps(item)}>
          <Text>{table.isSelected(item) ? '✓ ' : ''}{item}</Text>
        </NativePressable>
      )}
    />
  )
}

export function TreeHookRecipe() {
  const tree = useTree({
    items: [{ id: 'jp', label: 'Japan', children: [
      { id: 'tyo', label: 'Tokyo', data: { trips: 4 } },
    ] }],
    itemLabel: (item) => item.data ? item.label + ', ' + item.data.trips + ' trips' : item.label,
  })
  return (
    <FlatList
      data={tree.rows} extraData={tree.value} keyExtractor={(row) => row.item.id}
      renderItem={({ item: row }) => (
        <NativePressable {...tree.rowProps(row)} style={{ paddingStart: row.depth * 16 }}>
          <Text>{row.item.label} {row.item.data?.trips}{row.item.id === tree.value ? ' ✓' : ''}</Text>
        </NativePressable>
      )}
    />
  )
}

export function InfiniteListHookRecipe() {
  const list = useInfiniteList<string, number>({
    keyExtractor: String,
    loadPage: async ({ cursor }) => cursor === null
      ? { items: ['Kyoto', 'Tokyo'], nextCursor: 2 }
      : { items: ['Kobe'] },
  })
  return (
    <FlatList
      data={list.items} keyExtractor={String} renderItem={({ item }) => <Text>{item}</Text>}
      onEndReached={list.loadMore} onRefresh={list.refresh} refreshing={list.status === 'refreshing'}
      ListFooterComponent={list.status === 'error'
        ? <NativePressable accessibilityRole="button" onPress={list.retry}><Text>Retry</Text></NativePressable>
        : undefined}
    />
  )
}
