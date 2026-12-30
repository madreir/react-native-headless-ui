import { useState } from 'react'
import { FlatList, ScrollView, StyleSheet, View } from 'react-native'
import { Pressable } from '@madreir/react-native-headless-ui/pressable'
import { ToggleGroup, ToggleGroupItem } from '@madreir/react-native-headless-ui/toggle-group'
import { ArrowUpRight, ChevronRight } from './icons'
import { Landscape } from './Landscape'
import { groups, searchCatalog, symbols } from './library'
import type { Navigate } from './library'
import { Action, Hint, SearchBox, styles, Txt, useColors } from './ui'

export function Catalog({ navigate }: { navigate: Navigate }) {
  const c = useColors()
  const [query, setQuery] = useState('')
  const [group, setGroup] = useState('All')
  const [focused, setFocused] = useState(false)
  const matches = searchCatalog(query).filter((entry) => group === 'All' || group === entry.group)

  return (
    <FlatList
      data={matches} keyExtractor={({ id }) => id} testID="catalog-list"
      keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" automaticallyAdjustKeyboardInsets
      showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 30 }}
      ListHeaderComponent={
        <View style={{ paddingTop: 6, paddingBottom: 12, gap: 12 }}>
          {!focused && !query && (
            <Pressable testID="open-trip" accessibilityLabel="Open trip planner" onPress={() => navigate('trip')}
              style={({ pressed }) => [local.trip, pressed && { opacity: 0.83 }]}>
              <View style={StyleSheet.absoluteFill}><Landscape /></View>
              <View style={local.tripContent}>
                <View style={styles.flex}>
                  <Txt maxFontSizeMultiplier={1.3} numberOfLines={1} adjustsFontSizeToFit
                    style={[styles.kicker, { color: '#fbdfb3' }]}>FEATURED DEMO</Txt>
                  <Txt numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.35} style={local.title}>Trip planner</Txt>
                </View>
                <View style={[styles.target, { backgroundColor: '#ffffff' }]}><ArrowUpRight size={22} color="#162948" /></View>
              </View>
            </Pressable>
          )}
          <View style={{ gap: 13, paddingHorizontal: 19, marginTop: 8 }}>
            <View style={[styles.between, { flexWrap: 'wrap', rowGap: 4 }]}>
              <Txt accessibilityRole="header" style={styles.h2} numberOfLines={1} adjustsFontSizeToFit>Components</Txt>
              <Hint style={[styles.label, styles.numeric]}>{matches.length} {matches.length === 1 ? 'entry' : 'entries'}</Hint>
            </View>
            <SearchBox testID="catalog-search" accessibilityLabel="Search components" value={query} onValueChange={setQuery}
              placeholder="Search components" onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} />
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingHorizontal: 19 }}>
            <ToggleGroup required value={[group]} onValueChange={([next]) => setGroup(next)} style={[styles.row, { gap: 7 }]}>
              {groups.map((name) => (
                <ToggleGroupItem key={name} value={name} testID={'group-' + name} hitSlop={3}
                  style={({ selected, pressed }) => [local.chip, { backgroundColor: selected ? c.ink : pressed ? c.line : c.panel }]}>
                  {({ selected }) => <Txt style={[styles.label, { color: selected ? c.panel : c.sub }]}>{name}</Txt>}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </ScrollView>
        </View>
      }
      ListEmptyComponent={
        <View style={[styles.stack, { padding: 28, alignItems: 'center' }]}>
          <Txt style={styles.title}>No components found</Txt>
          <Action secondary onPress={() => { setGroup('All'); setQuery('') }}>Clear filters</Action>
        </View>
      }
      renderItem={({ item, index }) => {
        const Icon = symbols[item.id]
        const [color, backgroundColor] = item.group === 'Choices' || item.group === 'Motion' ? [c.green, c.mint]
          : item.group === 'Dates' || item.group === 'Gestures' ? [c.danger, c.rose] : [c.accent, c.tint]
        return (
          <Pressable testID={'open-' + item.id} accessibilityLabel={item.name} onPress={() => navigate(item.id)}
            style={({ pressed }) => [styles.row, local.entry, {
              backgroundColor: pressed ? c.inset : c.panel,
              borderTopLeftRadius: index === 0 ? 20 : 0, borderTopRightRadius: index === 0 ? 20 : 0,
              borderBottomLeftRadius: index === matches.length - 1 ? 20 : 0, borderBottomRightRadius: index === matches.length - 1 ? 20 : 0,
            }]}>
            <View style={[styles.center, { backgroundColor, borderRadius: 11, height: 36, width: 36 }]}>
              <Icon size={19} color={color} />
            </View>
            <View style={[styles.row, styles.flex, { minHeight: 65, borderColor: c.line,
              borderBottomWidth: index === matches.length - 1 ? 0 : StyleSheet.hairlineWidth }]}>
              <Txt style={[styles.title, styles.flex]}>{item.title}</Txt>
              <ChevronRight size={18} color={c.faint} />
            </View>
          </Pressable>
        )
      }} />
  )
}

const local = StyleSheet.create({
  trip: { aspectRatio: 2.03, backgroundColor: '#13284d', borderRadius: 24, marginHorizontal: 19, overflow: 'hidden', justifyContent: 'flex-end' },
  tripContent: { flexDirection: 'row', alignItems: 'flex-end', gap: 12, padding: 18 },
  title: { color: 'white', letterSpacing: -1, fontWeight: '700', fontSize: 28, lineHeight: 32 },
  entry: { marginHorizontal: 19, paddingHorizontal: 15, gap: 13 },
  chip: { paddingHorizontal: 16, minHeight: 38, justifyContent: 'center', borderRadius: 23 },
})
