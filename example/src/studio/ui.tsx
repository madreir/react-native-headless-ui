import { createContext, useContext } from 'react'
import type { ComponentProps, ReactNode } from 'react'
import { Platform, StyleSheet, Text, View, useWindowDimensions } from 'react-native'
import type { StyleProp, ViewStyle } from 'react-native'
import { Pressable } from '@madreir/react-native-headless-ui/pressable'
import { SearchField } from '@madreir/react-native-headless-ui/search-field'
import { Check, CircleX, Search } from './icons'

export const light = {
  dark: false, bg: '#f6f6f3', panel: '#ffffff', ink: '#191c21', sub: '#616670',
  faint: '#747982', line: '#dfdfde', inset: '#f1f2f4', accent: '#334fd2', tint: '#e9eeff',
  danger: '#bc3828', rose: '#ffede6', green: '#137556', mint: '#e1f4ec',
}
export const dark: typeof light = {
  dark: true, bg: '#111215', panel: '#1e2025', ink: '#f5f6fa', sub: '#b3b8c5',
  faint: '#a5a9b5', line: '#383b44', inset: '#2a2d34', accent: '#a7b6ff', tint: '#303961',
  danger: '#ff9885', rose: '#512e2d', green: '#7de2bd', mint: '#213e34',
}
export const Theme = createContext(light)
export const useColors = () => useContext(Theme)
export function useStackedLayout() {
  const { width, fontScale } = useWindowDimensions()
  return Math.min(width, 640) / fontScale < 240
}
export const mono = Platform.select({ ios: 'Menlo', default: 'monospace' })

export const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  center: { alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
  stack: { gap: 14 },
  target: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 22 },
  control: { minHeight: 48, paddingVertical: 11, paddingHorizontal: 15, borderRadius: 14,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9 },
  h1: { fontSize: 33, lineHeight: 40, fontWeight: '700', letterSpacing: -1.3 },
  h2: { fontSize: 22, lineHeight: 28, fontWeight: '700', letterSpacing: -0.65 },
  title: { fontSize: 16, fontWeight: '600', letterSpacing: -0.22 },
  label: { fontSize: 14, fontWeight: '600', letterSpacing: -0.1 },
  caption: { fontSize: 13, lineHeight: 19 },
  kicker: { fontSize: 11, letterSpacing: 1.4, fontWeight: '700' },
  numeric: { fontVariant: ['tabular-nums'] },
  input: { paddingHorizontal: 13, minHeight: 48, borderWidth: 1, borderRadius: 14, fontSize: 16 },
  option: { minHeight: 46, paddingHorizontal: 12, paddingVertical: 9, justifyContent: 'center', borderRadius: 11 },
  pill: { paddingVertical: 6, paddingHorizontal: 11, borderRadius: 22, alignSelf: 'flex-start' },
  sheet: { gap: 12, borderRadius: 24, padding: 20, width: '100%', maxWidth: 430, alignSelf: 'center' },
  scrim: { backgroundColor: 'rgba(9,16,34,0.51)' },
})

type CopyProps = ComponentProps<typeof Text> & { tone?: 'ink' | 'sub' | 'accent' | 'faint' | 'green' | 'danger' }
export function Txt({ tone = 'ink', style, ...props }: CopyProps) {
  const c = useColors()
  return <Text {...props} style={[{ color: c[tone], fontSize: 16, lineHeight: 22, letterSpacing: -0.16 }, style]} />
}

export function Hint(props: CopyProps) {
  return <Txt tone="sub" {...props} style={[styles.caption, props.style]} />
}

export function Action({ children, onPress, testID, secondary, danger, disabled, icon, style }: {
  children: string; onPress: () => void; testID?: string; secondary?: boolean; danger?: boolean
  disabled?: boolean; icon?: ReactNode; style?: StyleProp<ViewStyle>
}) {
  const c = useColors()
  return (
    <Pressable testID={testID} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [styles.control, {
        backgroundColor: secondary ? c.inset : danger ? '#bc3828' : c.ink,
        opacity: disabled ? 0.4 : pressed ? 0.75 : 1,
      }, style]}>
      {icon}
      <Txt maxFontSizeMultiplier={2} numberOfLines={1} adjustsFontSizeToFit style={[styles.title, {
        flexShrink: 1, textAlign: 'center', color: secondary ? c.ink : danger ? 'white' : c.panel,
      }]}>{children}</Txt>
    </Pressable>
  )
}

export function IconButton({ label, onPress, children, testID, quiet }: {
  label: string; onPress: () => void; children: ReactNode; testID?: string; quiet?: boolean
}) {
  const c = useColors()
  return (
    <Pressable testID={testID} accessibilityLabel={label} onPress={onPress}
      style={({ pressed }) => [styles.target, { backgroundColor: pressed ? c.line : quiet ? 'transparent' : c.panel }]}>
      {children}
    </Pressable>
  )
}

export function SearchBox(props: ComponentProps<typeof SearchField>) {
  const c = useColors()
  return (
    <SearchField
      autoCapitalize="none" maxFontSizeMultiplier={1.7} placeholderTextColor={c.faint} keyboardAppearance={c.dark ? 'dark' : 'light'}
      containerStyle={[styles.row, { borderRadius: 15, paddingLeft: 15, backgroundColor: c.panel }]}
      leading={<Search size={20} color={c.sub} />} clearStyle={styles.target}
      renderClear={<CircleX size={19} color={c.sub} />}
      style={{ minHeight: 48, fontSize: 16, paddingHorizontal: 0, color: c.ink }}
      {...props} />
  )
}

export function CheckMark({ checked, mixed }: { checked: boolean; mixed?: boolean }) {
  const c = useColors()
  return (
    <View style={[styles.center, { width: 23, height: 23, borderRadius: 7, borderWidth: 1.5,
      borderColor: checked || mixed ? c.accent : c.faint, backgroundColor: checked || mixed ? c.accent : 'transparent' }]}>
      {mixed ? <View style={{ width: 11, height: 2, backgroundColor: c.panel }} />
        : checked && <Check size={16} color={c.panel} strokeWidth={3} />}
    </View>
  )
}

export function Option({ label, selected, disabled, icon }: {
  label: string; selected?: boolean; disabled?: boolean; icon?: ReactNode
}) {
  const c = useColors()
  return (
    <View style={styles.row}>
      {icon}
      <Txt tone={selected ? 'accent' : 'ink'} style={[styles.flex, disabled && { opacity: 0.4 }]}>{label}</Txt>
      {selected && <Check size={18} color={c.accent} strokeWidth={2.5} />}
    </View>
  )
}

export function useControlStyles() {
  const c = useColors()
  return {
    input: [styles.input, { borderColor: c.line, color: c.ink, backgroundColor: c.panel }],
    trigger: ({ pressed }: { pressed: boolean }) => [styles.control, { backgroundColor: c.ink, opacity: pressed ? 0.75 : 1 }],
    option: ({ selected, pressed }: { selected?: boolean; pressed: boolean }) =>
      [styles.option, { backgroundColor: pressed ? c.inset : selected ? c.tint : 'transparent' }],
    modal: [styles.sheet, { backgroundColor: c.panel }],
  }
}

export const stations = ['Tokyo', 'Kyoto', 'Osaka', 'Nara', 'Hakone'].map((label, index) => ({
  label, value: label, disabled: index === 3,
}))
