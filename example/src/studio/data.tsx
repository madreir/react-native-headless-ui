import { useState } from 'react'
import { View } from 'react-native'
import { Avatar } from '@madreir/react-native-headless-ui/avatar'
import { Countdown } from '@madreir/react-native-headless-ui/countdown'
import { DataTable } from '@madreir/react-native-headless-ui/data-table'
import { Highlight } from '@madreir/react-native-headless-ui/highlight'
import { Progress } from '@madreir/react-native-headless-ui/progress'
import { ReanimatedSkeleton as Skeleton } from '@madreir/react-native-headless-ui/reanimated/motion'
import { Tree } from '@madreir/react-native-headless-ui/tree'
import { FileText, Folder, FolderOpen, Minus, Plus } from './icons'
import { Action, Hint, IconButton, Option, SearchBox, styles, Txt, useColors, useControlStyles } from './ui'
import { Toggle } from './choices'
import { Tickets } from './Tickets'

const fares = [
  { to: 'Tokyo', minutes: 82, fare: 39 }, { to: 'Kyoto', minutes: 126, fare: 72 },
  { to: 'Kobe', minutes: 104, fare: 66 }, { to: 'Osaka', minutes: 93, fare: 57 },
]

function Timetable() {
  const c = useColors()
  const [picked, setPicked] = useState<readonly string[]>(['Kyoto'])
  return (
    <>
      <DataTable rows={fares} keyExtractor={(row) => row.to} selection={picked} onSelectionChange={setPicked}
        selectable="multiple" rowLabel={(row) => row.to + ', $' + row.fare}
        columns={[
          { id: 'to', label: 'City', compare: (a, b) => a.to.localeCompare(b.to),
            renderCell: (row) => <Txt numberOfLines={1} adjustsFontSizeToFit>{row.to}</Txt> },
          { id: 'time', label: 'Time', compare: (a, b) => a.minutes - b.minutes,
            renderCell: (row) => <Txt numberOfLines={1} adjustsFontSizeToFit>{row.minutes}m</Txt> },
          { id: 'price', label: 'Fare', compare: (a, b) => a.fare - b.fare,
            renderCell: (row) => <Txt numberOfLines={1} adjustsFontSizeToFit>{'$' + row.fare}</Txt> },
        ]}
        headerCellStyle={styles.option} cellStyle={styles.option}
        renderHeader={({ label }, { direction }) => (
          <Txt tone={direction ? 'accent' : 'sub'} style={styles.label} adjustsFontSizeToFit numberOfLines={1}>
            {label}{direction === 'asc' ? ' ↑' : direction === 'desc' ? ' ↓' : ''}
          </Txt>
        )}
        rowStyle={({ pressed, selected }) => ({ borderRadius: 12, backgroundColor: pressed ? c.inset : selected ? c.tint : c.panel })} />
      <Hint>Selected · {picked.join(', ') || 'None'}</Hint>
      <Tickets />
    </>
  )
}

function Outline() {
  const c = useColors()
  const { option } = useControlStyles()
  return (
    <Tree defaultExpanded={['trip']} defaultValue="tickets" itemStyle={option}
      items={[
        { id: 'trip', label: 'Japan', children: [
          { id: 'tickets', label: 'Rail tickets' },
          { id: 'photos', label: 'Postcards', children: [
            { id: 'hakone', label: 'Hakone' }, { id: 'shinjuku', label: 'Shinjuku' },
          ] },
          { id: 'notes', label: 'Notes' },
        ] },
        { id: 'ideas', label: 'Ideas', children: [{ id: 'walks', label: 'Coastal walks' }] },
      ]}
      renderItem={({ label }, { branch, expanded, selected }) => {
        const Icon = !branch ? FileText : expanded ? FolderOpen : Folder
        return <Option label={label} selected={selected} icon={<Icon color={branch ? c.accent : c.sub} size={19} />} />
      }} />
  )
}

function Group() {
  const c = useColors()
  const [names, setNames] = useState(['Hana Sato', 'Alex Cruz', 'Noah Lee', 'Emi Aoki'])
  return (
    <>
      <View style={[styles.row, { gap: 0, paddingStart: 10 }]}>
        {names.map((name, i) => (
          <Avatar key={name} name={name} style={[styles.center, { marginStart: -10, width: 60, height: 60, borderRadius: 30,
            backgroundColor: [c.tint, c.rose, c.mint, c.inset][i], borderWidth: 3, borderColor: c.panel }]}
            textStyle={[styles.title, { color: [c.accent, c.danger, c.green, c.ink][i] }]} />
        ))}
      </View>
      <View style={styles.between}>
        <Txt style={styles.title}>{names[0]}</Txt>
        <Action secondary onPress={() => setNames([...names.slice(1), names[0]])}>Next host</Action>
      </View>
    </>
  )
}

function Mark() {
  const c = useColors()
  const [query, setQuery] = useState('Kyoto')
  return (
    <>
      <SearchBox accessibilityLabel="Highlight words" placeholder="Find in text" value={query} onValueChange={setQuery}
        containerStyle={{ gap: 10, paddingLeft: 12, backgroundColor: c.inset, borderRadius: 12 }} />
      <Highlight text="From Kyoto Station, take the train to Arashiyama. Return to Kyoto before sunset."
        query={query} style={{ color: c.ink, fontSize: 18, lineHeight: 28 }}
        matchStyle={{ backgroundColor: '#fadb83', color: '#302613' }} />
    </>
  )
}

function Download() {
  const c = useColors()
  const [value, setValue] = useState(60)
  return (
    <>
      <View style={styles.between}>
        <Txt style={styles.title}>Offline maps</Txt>
        <Txt style={styles.numeric} tone="accent">{value}%</Txt>
      </View>
      <Progress value={value} accessibilityLabel="Offline maps"
        style={{ minHeight: 44, justifyContent: 'center', marginVertical: -10 }}>
        {({ fraction }) => (
          <View style={{ borderRadius: 7, height: 11, backgroundColor: c.inset }}>
            <View style={{ backgroundColor: c.accent, height: 11, borderRadius: 7, width: `${(fraction ?? 0) * 100}%` }} />
          </View>
        )}
      </Progress>
      <View style={styles.between}>
        <Hint>{value / 20} of 5 cities</Hint>
        <View style={styles.row}>
          <IconButton label="One fewer city" onPress={() => setValue(Math.max(0, value - 20))}><Minus color={c.ink} size={20} /></IconButton>
          <IconButton label="One more city" onPress={() => setValue(Math.min(100, value + 20))}><Plus color={c.ink} size={20} /></IconButton>
        </View>
      </View>
    </>
  )
}

function Loading() {
  const c = useColors()
  const [loading, setLoading] = useState(true)
  return (
    <>
      <View style={styles.row}>
        <Skeleton loading={loading} placeholderStyle={{ backgroundColor: c.line, borderRadius: 28 }}>
          <Avatar name="Hana Sato" style={[styles.center, { backgroundColor: c.rose, width: 54, height: 54, borderRadius: 27 }]}
            textStyle={{ color: c.danger }} />
        </Skeleton>
        <View style={{ gap: 7 }}>
          <Skeleton loading={loading} placeholderStyle={{ borderRadius: 6, backgroundColor: c.line }}><Txt style={styles.title}>Hana Sato</Txt></Skeleton>
          <Skeleton loading={loading} placeholderStyle={{ borderRadius: 6, backgroundColor: c.inset }}><Hint>Local guide · Tokyo</Hint></Skeleton>
        </View>
      </View>
      <Toggle label="Loading" checked={loading} onChange={setLoading} />
    </>
  )
}

function Timer() {
  return (
    <Countdown duration={15000} autoStart={false}>
      {({ seconds, running, finished, start, pause, reset }) => (
        <>
          <Txt numberOfLines={1} adjustsFontSizeToFit style={[styles.h1, styles.numeric, { textAlign: 'center' }]}>
            {finished ? 'Time’s up' : '00:' + String(seconds).padStart(2, '0')}
          </Txt>
          <View style={styles.row}>
            <Action style={styles.flex} secondary onPress={() => reset(false)}>Reset</Action>
            <Action style={styles.flex} onPress={finished ? () => reset(true) : running ? pause : start}>
              {finished ? 'Restart' : running ? 'Pause' : 'Start'}
            </Action>
          </View>
        </>
      )}
    </Countdown>
  )
}

export const data = {
  'data-table': Timetable, tree: Outline, avatar: Group, highlight: Mark, progress: Download, skeleton: Loading, countdown: Timer,
}
