import { useMemo, useRef, useState } from 'react'
import { FlatList, Pressable, View, useWindowDimensions } from 'react-native'
import { useDataTable } from '@madreir/react-native-headless-ui/data-table'
import { Dialog, DialogBackdrop, DialogContent } from '@madreir/react-native-headless-ui/dialog'
import { Check, X } from './icons'
import { Action, Hint, IconButton, mono, styles, Txt, useColors } from './ui'

const cities = ['Kyoto', 'Tokyo', 'Osaka', 'Kobe', 'Uji', 'Nikko']
const count = 10_000
type Ticket = { id: string; city: string; fare: number }
const columns = [
  { id: 'id', label: 'Ticket', compare: (a: Ticket, b: Ticket) => Number(a.id) - Number(b.id) },
  { id: 'city', label: 'City', compare: (a: Ticket, b: Ticket) => a.city.localeCompare(b.city) },
  { id: 'fare', label: 'Fare', compare: (a: Ticket, b: Ticket) => a.fare - b.fare },
]
const key = (ticket: Ticket) => ticket.id

function Rows() {
  const c = useColors()
  const { fontScale } = useWindowDimensions()
  const height = Math.max(50, Math.ceil(26 * fontScale + 18))
  const ref = useRef<FlatList<Ticket>>(null)
  const rows = useMemo(() => Array.from({ length: count }, (_, i) => ({
    id: String(i + 1).padStart(5, '0'), city: cities[i % cities.length], fare: 12 + (i * 17) % 85,
  })), [])
  const table = useDataTable({
    rows, columns, keyExtractor: key, selectable: 'multiple', defaultSort: { column: 'id', direction: 'asc' },
    rowLabel: (ticket) => 'Ticket ' + ticket.id + ', ' + ticket.city + ', $' + ticket.fare,
  })
  return (
    <>
      <View style={[styles.row, { paddingHorizontal: 10 }]}>
        {columns.map((column) => (
          <Pressable key={column.id} {...table.headerProps(column)} testID={'sort-' + column.id}
            style={[styles.flex, { minHeight: 44, justifyContent: 'center' }]}>
            <Txt style={styles.label} tone={table.sort?.column === column.id ? 'accent' : 'sub'}
              numberOfLines={1} adjustsFontSizeToFit>
              {column.label}{table.sort?.column === column.id ? table.sort.direction === 'asc' ? ' ↑' : ' ↓' : ''}
            </Txt>
          </Pressable>
        ))}
        <View style={{ width: 18 }} />
      </View>
      <FlatList
        ref={ref} data={table.rows} extraData={table.selection} keyExtractor={key}
        style={styles.flex} testID="tickets" windowSize={5}
        getItemLayout={(_, index) => ({ index, length: height, offset: height * index })}
        renderItem={({ item }) => {
          const selected = table.isSelected(item)
          return (
            <Pressable {...table.rowProps(item)} testID={'ticket-' + item.id}
              style={({ pressed }) => [styles.row, { height, borderRadius: 12, paddingHorizontal: 10,
                backgroundColor: pressed ? c.inset : selected ? c.tint : c.panel }]}>
              <Txt style={[styles.flex, { fontFamily: mono, fontSize: 14 }]} numberOfLines={1} adjustsFontSizeToFit>{item.id}</Txt>
              <Txt style={styles.flex} numberOfLines={1} adjustsFontSizeToFit>{item.city}</Txt>
              <Txt style={[styles.flex, styles.numeric]} numberOfLines={1} adjustsFontSizeToFit>{'$' + item.fare}</Txt>
              <View style={{ width: 18 }}>{selected && <Check size={18} color={c.accent} />}</View>
            </Pressable>
          )
        }} />
      <Hint accessibilityLiveRegion="polite" style={styles.numeric}>{table.selection.length} selected</Hint>
      <View style={styles.row}>
        <Action secondary style={styles.flex} onPress={() => ref.current?.scrollToOffset({ offset: 0, animated: false })}>
          First row
        </Action>
        <Action style={styles.flex} onPress={() => ref.current?.scrollToEnd({ animated: false })}>Last row</Action>
      </View>
    </>
  )
}

export function Tickets() {
  const c = useColors()
  const { height } = useWindowDimensions()
  const [open, setOpen] = useState(false)
  return (
    <>
      <Action testID="all-tickets" onPress={() => setOpen(true)} secondary>Browse 10,000 tickets</Action>
      <Dialog open={open} onOpenChange={setOpen} containerStyle={{ padding: 18 }}>
        <DialogBackdrop style={styles.scrim} />
        <DialogContent style={[styles.sheet, { height: Math.min(700, height * 0.82), backgroundColor: c.panel }]}>
          <View style={styles.between}>
            <View style={styles.flex}>
              <Txt style={styles.h2}>10,000 tickets</Txt>
              <Hint>useDataTable + FlatList</Hint>
            </View>
            <IconButton label="Close tickets" onPress={() => setOpen(false)}><X size={20} color={c.ink} /></IconButton>
          </View>
          <Rows />
        </DialogContent>
      </Dialog>
    </>
  )
}
