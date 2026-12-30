import { useState } from 'react'
import { ScrollView, StyleSheet, Text, View } from 'react-native'
import * as Clipboard from 'expo-clipboard'
import { Pressable } from '@madreir/react-native-headless-ui/pressable'
import { Segment, SegmentList, SegmentedControl } from '@madreir/react-native-headless-ui/segmented-control'
import { catalog } from './library'
import type { EntryId, Mode } from './library'
import { demos } from './demos'
import { Check, Copy, RotateCcw } from './icons'
import { Hint, IconButton, mono, styles, Txt, useColors } from './ui'

function StarterCode({ code, title = 'Starter' }: { code: string; title?: string }) {
  const [status, setStatus] = useState('Copy')
  async function copy() {
    try {
      const ok = await Clipboard.setStringAsync(code)
      setStatus(ok ? 'Copied' : 'Retry')
    } catch {
      setStatus('Retry')
    }
  }
  return (
    <View style={{ gap: 12 }}>
      <View style={{ borderRadius: 18, backgroundColor: '#191c25', overflow: 'hidden' }}>
        <View style={[styles.between, { paddingHorizontal: 15, paddingVertical: 2, borderBottomWidth: 1, borderColor: '#323540' }]}>
          <Txt style={[styles.flex, styles.label, { color: '#b5c3de' }]}>{title} · TSX</Txt>
          <Pressable testID="copy-code"
            accessibilityLabel={status === 'Copy' ? title === 'Starter' ? 'Copy starter code' : 'Copy hook code' : status}
            accessibilityLiveRegion="polite" onPress={copy}
            style={[styles.row, { minHeight: 44, gap: 6 }]}>
            {status === 'Copied' ? <Check color="#8beeb5" size={16} /> : <Copy color="white" size={16} />}
            <Txt style={[styles.label, { color: 'white' }]}>{status}</Txt>
          </Pressable>
        </View>
        <ScrollView horizontal contentContainerStyle={{ padding: 16 }}>
          <Text selectable style={{ color: '#e5e9f2', fontFamily: mono, fontSize: 13, lineHeight: 21 }}>
            {code.split(/('[^'\n]*'|"[^"\n]*"|\b(?:return|import|from|export|function|const|true|false)\b|\b[A-Z]\w+\b)/g)
              .map((part, i) => i % 2 === 0 ? part : (
                <Text key={i} style={{ color: /^['"]/.test(part) ? '#bce7b0' : /^[A-Z]/.test(part) ? '#a3caff' : '#fdb59e' }}>{part}</Text>
              ))}
          </Text>
        </ScrollView>
      </View>
      <Hint>Copy this minimal example, then add your own styles and icons. The preview uses the demo app’s theme.</Hint>
    </View>
  )
}

export function Detail({ id, initialMode = 'Preview' }: { id: EntryId; initialMode?: Mode }) {
  const c = useColors()
  const entry = catalog.find((item) => item.id === id)!
  const Demo = demos[id]
  const [mode, setMode] = useState<string>(initialMode)
  const [revision, reset] = useState(0)
  return (
    <ScrollView testID="detail-scroll" automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 19, paddingTop: 14, paddingBottom: 40, gap: 20 }}>
      <View style={{ gap: 7 }}>
        <Txt accessibilityRole="header" testID={'title-' + id} maxFontSizeMultiplier={1.6}
          numberOfLines={2} adjustsFontSizeToFit style={styles.h1}>{entry.title}</Txt>
        <Txt tone="sub">{entry.summary}</Txt>
      </View>
      <View style={styles.between}>
        <SegmentedControl value={mode} onValueChange={setMode} style={{ flex: 1, maxWidth: 258 }}>
          <SegmentList style={[styles.row, { gap: 2, backgroundColor: c.line, padding: 3, borderRadius: 14 }]}>
            {(entry.hookCode ? ['Preview', 'Code', 'Hook'] : ['Preview', 'Code']).map((tab) => (
              <Segment key={tab} value={tab} testID={'tab-' + tab}
                style={({ selected }) => [styles.center, styles.flex, { minHeight: 39, borderRadius: 11,
                  backgroundColor: selected ? c.panel : 'transparent' }]}>
                  {({ selected }) => (
                    <Txt numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.5}
                      tone={selected ? 'ink' : 'sub'} style={styles.label}>{tab}</Txt>
                  )}
              </Segment>
            ))}
          </SegmentList>
        </SegmentedControl>
        {mode === 'Preview' && (
          <IconButton testID="reset" label="Reset example" onPress={() => reset((n) => n + 1)}>
            <RotateCcw color={c.ink} size={19} />
          </IconButton>
        )}
      </View>
      {mode === 'Preview' ? (
        <View style={[styles.stack, { borderRadius: 22, padding: 18, minHeight: 165, justifyContent: 'center', backgroundColor: c.panel }]}>
          <Demo key={revision} />
        </View>
      ) : mode === 'Hook' && entry.hookCode
        ? <StarterCode key="hook" code={entry.hookCode} title={entry.hook} />
        : <StarterCode key="component" code={entry.code} />}
      <View style={{ gap: 9, paddingHorizontal: 3 }}>
        <Txt style={styles.title}>How it works</Txt>
        <Txt tone="sub" style={{ fontSize: 15, lineHeight: 23 }}>{entry.guide}</Txt>
      </View>
      <View style={{ gap: 9, padding: 3, borderTopColor: c.line, borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 18 }}>
        <Hint style={styles.kicker}>IMPORT PATH</Hint>
        <Txt selectable tone="accent" style={{ fontFamily: mono, fontSize: 13 }}>@madreir/react-native-headless-ui/{id}</Txt>
      </View>
    </ScrollView>
  )
}
