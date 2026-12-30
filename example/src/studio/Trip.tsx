import { useState } from 'react'
import { ScrollView, StyleSheet, View } from 'react-native'
import { Checkbox } from '@madreir/react-native-headless-ui/checkbox'
import { Dialog, DialogBackdrop, DialogContent } from '@madreir/react-native-headless-ui/dialog'
import { Pressable } from '@madreir/react-native-headless-ui/pressable'
import { Toast } from '@madreir/react-native-headless-ui/toast'
import type { DateRange } from '@madreir/react-native-headless-ui/date-range-picker'
import { CalendarDays, ChevronRight, CircleCheck } from './icons'
import { Action, CheckMark, Hint, styles, Txt, useColors, useControlStyles, useStackedLayout } from './ui'
import { Landscape } from './Landscape'
import { Passengers } from './inputs'
import { Interests, Toggle } from './choices'
import { initialRange, TravelDates, tripLabel } from './dates'

function nights(range: DateRange) {
  return range.end ? Math.round((Date.parse(range.end) - Date.parse(range.start)) / 86400000) : 0
}

export function Trip() {
  const c = useColors()
  const stacked = useStackedLayout()
  const { modal } = useControlStyles()
  const [range, setRange] = useState<DateRange>(initialRange)
  const [draft, setDraft] = useState<DateRange | null>(null)
  const [open, setOpen] = useState(false)
  const [count, setCount] = useState(2)
  const [picked, setPicked] = useState<readonly string[]>(['Nature', 'Food'])
  const [rail, setRail] = useState(true)
  const [breakfast, setBreakfast] = useState(false)
  const [saved, setSaved] = useState('')
  const [message, setMessage] = useState(false)
  const plan = JSON.stringify([range, count, picked, rail, breakfast])
  const total = (nights(range) * (92 + (breakfast ? 14 : 0)) + (rail ? 36 : 0)) * count
  const block = [styles.stack, { backgroundColor: c.panel, borderRadius: 22, padding: 18 }]
  return (
    <>
      <ScrollView testID="trip-scroll" keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets
        showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 19, paddingTop: 6, gap: 14 }}>
        <View style={{ backgroundColor: c.panel, borderRadius: 24, overflow: 'hidden' }}>
          <View style={{ width: '100%', aspectRatio: 2 }}><Landscape /></View>
          <View style={{ padding: 18, gap: 6 }}>
            <Txt tone="accent" maxFontSizeMultiplier={1.8} style={styles.kicker}>HAKONE · JAPAN</Txt>
            <Txt maxFontSizeMultiplier={1.8} style={styles.h1}>Fuji getaway</Txt>
            <Hint>Mountain inn · $92 per person per night</Hint>
          </View>
        </View>
        <View style={block}>
          <Pressable onPress={() => { setDraft(range); setOpen(true) }} testID="trip-dates" style={[styles.row, { minHeight: 44 }]}>
            <CalendarDays size={19} color={c.accent} />
            <View style={[styles.flex, stacked ? { gap: 5 } : styles.between]}>
              <Txt style={[styles.title, { flexShrink: 1 }]}>{tripLabel(range)}</Txt>
              <Hint>{nights(range)} {nights(range) === 1 ? 'night' : 'nights'}</Hint>
            </View>
            <ChevronRight size={18} color={c.faint} />
          </Pressable>
          <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: c.line }} />
          <Passengers count={count} change={setCount} />
        </View>
        <View style={block}>
          <Txt style={styles.title}>What would you like to explore?</Txt>
          <Interests value={picked} change={setPicked} />
          <Hint>Choose up to three interests.</Hint>
        </View>
        <View style={block}>
          <Toggle label="Add rail pass · $36" testID="rail-pass" checked={rail} onChange={setRail} />
          <Checkbox testID="breakfast" checked={breakfast} onCheckedChange={(next) => setBreakfast(next === true)}
            style={[styles.row, { minHeight: 44 }]}>
            <CheckMark checked={breakfast} />
            <Txt style={styles.flex}>Breakfast · $14 per morning</Txt>
          </Checkbox>
          <Hint>Extras are per person. This demo keeps your saved plan until you leave the screen.</Hint>
        </View>
      </ScrollView>
      <View style={[stacked ? { gap: 8 } : styles.between, {
        paddingVertical: 13, paddingHorizontal: 19, borderTopColor: c.line, borderTopWidth: StyleSheet.hairlineWidth,
      }]}>
        <View style={stacked ? styles.between : { flex: 1 }}>
          <Hint maxFontSizeMultiplier={2}>Trip total</Hint>
          <Txt testID="total" maxFontSizeMultiplier={2} numberOfLines={1} adjustsFontSizeToFit
            style={[styles.h2, styles.numeric, { flexShrink: 1 }]}>{'$' + total}</Txt>
        </View>
        <Action testID="save-plan" disabled={saved === plan} onPress={() => { setMessage(true); setSaved(plan) }}
          style={{ minWidth: '48%' }}>{saved === plan ? 'Saved' : 'Save plan'}</Action>
      </View>
      {message && (
        <Toast accessibilityLabel="Plan saved" onDismiss={() => setMessage(false)} duration={2400}
          style={[styles.row, { position: 'absolute', bottom: 88, backgroundColor: c.mint,
            borderRadius: 16, padding: 17, left: 19, right: 19 }]}>
          <CircleCheck size={19} color={c.green} /><Txt tone="green" style={styles.title}>Plan saved</Txt>
        </Toast>
      )}
      <Dialog open={open} onOpenChange={setOpen} animationType="fade">
        <DialogBackdrop style={styles.scrim} />
        <DialogContent style={[modal, { width: '92%', maxHeight: '90%' }]}>
          <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 8 }}>
            <TravelDates value={draft} change={setDraft} />
          </ScrollView>
          <View style={styles.row}>
            <Action style={styles.flex} secondary onPress={() => setOpen(false)}>Cancel</Action>
            <Action style={styles.flex} testID="apply-range" disabled={!draft?.end} onPress={() => {
              if (draft?.end) { setRange(draft); setOpen(false) }
            }}>Apply</Action>
          </View>
        </DialogContent>
      </Dialog>
    </>
  )
}
