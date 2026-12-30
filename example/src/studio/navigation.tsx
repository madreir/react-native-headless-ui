import { useState } from 'react'
import { View } from 'react-native'
import { Tabs, Tab, TabList, TabIndicator, TabPanel } from '@madreir/react-native-headless-ui/tabs'
import { SegmentedControl, SegmentList, Segment } from '@madreir/react-native-headless-ui/segmented-control'
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from '@madreir/react-native-headless-ui/accordion'
import { Breadcrumb } from '@madreir/react-native-headless-ui/breadcrumb'
import { Pagination } from '@madreir/react-native-headless-ui/pagination'
import { Stepper } from '@madreir/react-native-headless-ui/stepper'
import { Carousel } from '@madreir/react-native-headless-ui/carousel'
import { ReanimatedCollapsibleHeader as CollapsibleHeader } from '@madreir/react-native-headless-ui/reanimated/motion'
import { Pressable } from '@madreir/react-native-headless-ui/pressable'
import { Check, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Ellipsis, Minus } from './icons'
import { Action, Hint, stations, styles, Txt, useColors } from './ui'
import { Landscape } from './Landscape'

const times = ['Morning', 'Noon', 'Dusk']

function Itinerary() {
  const c = useColors()
  return (
    <Tabs defaultValue="Morning" style={styles.stack}>
      <TabList style={[styles.row, { borderBottomColor: c.line, borderBottomWidth: 1 }]}>
        {times.map((label) => (
          <Tab key={label} value={label} style={[styles.center, styles.flex, { minHeight: 46 }]}>
            {({ selected }) => <Txt tone={selected ? 'accent' : 'sub'} style={styles.label}>{label}</Txt>}
          </Tab>
        ))}
        <TabIndicator style={{ backgroundColor: c.accent, height: 3 }} />
      </TabList>
      {times.map((name, i) => (
        <TabPanel key={name} value={name} style={styles.stack}>
          <View style={{ overflow: 'hidden', borderRadius: 16, aspectRatio: 2 }}><Landscape variant={i} /></View>
          <Txt style={styles.title}>{['Walk along the lake', 'Visit the open-air museum', 'Enjoy the hot springs'][i]}</Txt>
        </TabPanel>
      ))}
    </Tabs>
  )
}

function Transport() {
  const c = useColors()
  const [mode, setMode] = useState('Train')
  const options = ['Train', 'Bus', 'Car']
  return (
    <>
      <SegmentedControl value={mode} onValueChange={setMode}>
        <SegmentList style={[styles.row, { backgroundColor: c.inset, padding: 4, borderRadius: 15 }]}>
          {options.map((name) => (
            <Segment value={name} key={name} style={({ selected }) => [styles.center, styles.flex, {
              backgroundColor: selected ? c.panel : 'transparent', borderRadius: 12, minHeight: 42,
            }]}>
              {({ selected }) => <Txt tone={selected ? 'ink' : 'sub'} style={styles.title}>{name}</Txt>}
            </Segment>
          ))}
        </SegmentList>
      </SegmentedControl>
      <View style={styles.between}>
        <Txt tone="sub">Tokyo to Hakone</Txt>
        <Txt style={styles.title}>{['1h 26m', '2h 10m', '1h 45m'][options.indexOf(mode)]}</Txt>
      </View>
    </>
  )
}

function Answers() {
  const c = useColors()
  return (
    <Accordion defaultValue={['0']}>
      {[
        ['When is check-in?', 'Rooms are ready from 3 PM. You can leave your bags at the front desk earlier.'],
        ['Can I change my dates?', 'Choose a new arrival date in the trip planner.'],
        ['What is included?', 'Your stay includes the garden, tea room and outdoor baths.'],
      ].map(([question, answer], i) => (
        <AccordionItem key={question} value={String(i)}>
          <AccordionTrigger testID={'question-' + i} style={[styles.between, { minHeight: 55 }]}>
            {({ open }) => (
              <>
                <Txt style={[styles.title, styles.flex]}>{question}</Txt>
                {open ? <ChevronUp size={18} color={c.sub} /> : <ChevronDown size={18} color={c.sub} />}
              </>
            )}
          </AccordionTrigger>
          <AccordionContent><Txt tone="sub" style={{ paddingBottom: 14 }}>{answer}</Txt></AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  )
}

function Path() {
  const c = useColors()
  const [depth, setDepth] = useState(4)
  const path = ['Trips', 'Asia', 'Japan', 'Hakone'].map((label) => ({ id: label, label }))
  return (
    <>
      <Breadcrumb items={path.slice(0, depth)} maxItems={3} onSelect={(_, i) => setDepth(i + 1)}
        separator={<ChevronRight size={15} color={c.faint} />}
        renderToggle={(expanded) => <View style={styles.target}>{expanded ? <Minus color={c.accent} size={19} /> : <Ellipsis color={c.accent} size={19} />}</View>}
        itemStyle={[styles.target, { paddingHorizontal: 7 }]}
        renderItem={({ label }, { current }) => <Txt tone={current ? 'ink' : 'accent'} style={styles.label}>{label}</Txt>} />
      <Txt style={styles.h2}>{path[depth - 1].label}</Txt>
      {depth < 4 && <Action secondary onPress={() => setDepth(depth + 1)}>{'Open ' + path[depth].label}</Action>}
    </>
  )
}

function Pages() {
  const c = useColors()
  const [page, select] = useState(6)
  return (
    <>
      <Txt style={styles.title}>Page {page} of 20</Txt>
      <Hint>Showing places {1 + (page - 1) * 10}–{page * 10} of 200</Hint>
      <Pagination count={20} page={page} onPageChange={select} siblings={0} style={{ justifyContent: 'space-between' }}
        itemStyle={({ selected, disabled }) => [styles.center, { minHeight: 44, flex: 1, maxWidth: 46,
          backgroundColor: selected ? c.ink : c.inset, borderRadius: 13, opacity: disabled ? 0.4 : 1 }]}
        renderEllipsis={() => <Hint style={{ paddingHorizontal: 5 }}>…</Hint>}
        renderItem={({ page, type, selected }) => type === 'previous' ? <ChevronLeft size={17} color={c.ink} />
          : type === 'next' ? <ChevronRight size={17} color={c.ink} />
            : <Txt style={[styles.label, { color: selected ? c.panel : c.ink }]}>{page}</Txt>} />
    </>
  )
}

function Booking() {
  const c = useColors()
  return (
    <Stepper steps={['Route', 'Guests', 'Review'].map((name) => ({ value: name, label: name }))}
      style={styles.stack} linear listStyle={{ gap: 5 }}
      stepStyle={({ completed, current }) => [styles.center, styles.flex,
        { minHeight: 44, borderRadius: 12, backgroundColor: current ? c.tint : completed ? c.mint : c.inset }]}
      renderStep={({ label }, { completed, current }) => completed
        ? <Check color={c.green} size={20} /> : (
          <Txt tone={current ? 'accent' : 'sub'} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.7}
            style={styles.label}>{label}</Txt>
        )}>
      {({ index, next, previous, first, last, goTo }) => (
        <>
          <Txt style={styles.h2}>{['Tokyo → Hakone', '2 travelers', 'Ready to go'][index]}</Txt>
          <View style={styles.row}>
            <Action style={styles.flex} secondary disabled={first} onPress={previous}>Previous</Action>
            <Action style={styles.flex} onPress={last ? () => goTo('Route') : next}>{last ? 'Restart' : 'Continue'}</Action>
          </View>
        </>
      )}
    </Stepper>
  )
}

function Postcards() {
  const c = useColors()
  return (
    <Carousel testID="postcards" data={times} loop gap={12} accessibilityLabel="Postcards" style={{ gap: 10 }}
      renderItem={({ index }) => (
        <View style={{ aspectRatio: 2, borderRadius: 16, overflow: 'hidden' }}><Landscape variant={index} /></View>
      )}
      renderPagination={({ index, scrollToIndex }) => (
        <View style={styles.between}>
          <Txt style={styles.title}>{times[index]}</Txt>
          <View style={[styles.row, { gap: 0 }]}>
            {times.map((name, i) => (
              <Pressable key={name} accessibilityLabel={'Go to ' + name} onPress={() => scrollToIndex(i)}
                accessibilityState={{ selected: i === index }} style={styles.target}>
                <View style={{ height: 8, width: i === index ? 26 : 8, borderRadius: 4, backgroundColor: i === index ? c.accent : c.line }} />
              </Pressable>
            ))}
          </View>
        </View>
      )} />
  )
}

export function StopsList() {
  const c = useColors()
  return (
    <>
      {[...stations.map(({ label }) => label), 'Nikko', 'Uji', 'Kobe', 'Nagano', 'Kamakura', 'Himeji'].map((name, i) => (
        <View key={name} style={[styles.row, { height: 52, borderBottomColor: c.line, borderBottomWidth: 1 }]}>
          <Hint tone="accent" style={styles.numeric}>{String(i + 1).padStart(2, '0')}</Hint>
          <Txt>{name}</Txt>
        </View>
      ))}
    </>
  )
}

function Guide() {
  return (
    <View style={{ height: 325, overflow: 'hidden', borderRadius: 15 }}>
      <CollapsibleHeader testID="collapsing" nestedScrollEnabled height={160} collapsedHeight={45}
        contentContainerStyle={{ paddingHorizontal: 8 }}
        renderHeader={() => (
          <View pointerEvents="none" style={styles.flex}>
            <Landscape />
            <Txt style={[styles.title, { color: 'white', position: 'absolute', bottom: 10, left: 15 }]}>City guides</Txt>
          </View>
        )}>
        <StopsList />
      </CollapsibleHeader>
    </View>
  )
}

export const navigation = {
  tabs: Itinerary, 'segmented-control': Transport, accordion: Answers, breadcrumb: Path, pagination: Pages,
  stepper: Booking, carousel: Postcards, 'collapsible-header': Guide,
}
