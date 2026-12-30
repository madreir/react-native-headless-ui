import { ScrollView, StyleSheet, Text, View } from 'react-native'
import { LiquidGlassTabBar, isLiquidGlassTabBarSupported } from '@madreir/react-native-headless-ui-liquid-glass'

const tabs = [
  { key: 'today', title: 'Today', systemImage: 'sparkles' },
  { key: 'saved', title: 'Saved', systemImage: 'bookmark', selectedSystemImage: 'bookmark.fill', badge: '2' },
  { key: 'settings', title: 'Settings', systemImage: 'gearshape' },
]

const collections = [
  { title: 'Orchid', color: '#c9a8d7', ink: '#3d244b' },
  { title: 'Lichen', color: '#c9cc9a', ink: '#333822' },
  { title: 'Clay', color: '#e2b3a0', ink: '#532c20' },
  { title: 'Dusk', color: '#aabddc', ink: '#242f49' },
  { title: 'Sage', color: '#afd0bf', ink: '#254039' },
  { title: 'Amber', color: '#e8c990', ink: '#4d3619' },
]

export function GlassDemo() {
  return (
    <LiquidGlassTabBar tabs={tabs} tintColor="#71498a" minimizeBehavior="onScrollDown">
      <ScrollView style={styles.screen} contentContainerStyle={styles.content} contentInsetAdjustmentBehavior="automatic">
        <Text style={styles.label}>{isLiquidGlassTabBarSupported ? 'LIQUID GLASS' : 'SYSTEM TAB BAR'}</Text>
        <Text accessibilityRole="header" style={styles.heading}>Color studies</Text>
        <Text style={styles.caption}>Scroll down to minimize the tab bar.</Text>
        {collections.map(({ title, color, ink }) => (
          <View key={title} style={[styles.tile, { backgroundColor: color }]}>
            <Text style={[styles.tileTitle, { color: ink }]}>{title}</Text>
          </View>
        ))}
      </ScrollView>
      <View style={[styles.screen, styles.content]}>
        <Text accessibilityRole="header" style={styles.heading}>Saved</Text>
        {collections.slice(0, 2).map(({ title, color, ink }) => (
          <View key={title} style={[styles.tile, { backgroundColor: color }]}>
            <Text style={[styles.tileTitle, { color: ink }]}>{title}</Text>
          </View>
        ))}
      </View>
      <View style={[styles.screen, styles.content]}>
        <Text accessibilityRole="header" style={styles.heading}>Settings</Text>
        <Text style={styles.caption}>This tab uses an SF Symbol and the system material.</Text>
      </View>
    </LiquidGlassTabBar>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#f2edf8' },
  content: { padding: 18, gap: 12 },
  label: { color: '#71498a', fontSize: 12, fontWeight: '700', letterSpacing: 1.1 },
  heading: { color: '#211529', fontSize: 39, fontWeight: '700', letterSpacing: -1.5 },
  caption: { color: '#514361', fontSize: 15, paddingBottom: 5 },
  tile: { height: 152, padding: 16, justifyContent: 'flex-end', borderRadius: 14 },
  tileTitle: { fontSize: 29, fontWeight: '700', letterSpacing: -0.7 },
})
