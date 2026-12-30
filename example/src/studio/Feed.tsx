import { useRef, useState } from 'react'
import { ActivityIndicator, View, useWindowDimensions } from 'react-native'
import { Dialog, DialogBackdrop, DialogContent } from '@madreir/react-native-headless-ui/dialog'
import { InfiniteList } from '@madreir/react-native-headless-ui/infinite-list'
import { X } from './icons'
import { Action, Hint, IconButton, styles, Txt, useColors } from './ui'
import { Landscape } from './Landscape'
import { simulateRequest } from './simulate'

const places = ['Kyoto', 'Tokyo', 'Hakone', 'Nikko', 'Nara', 'Nagano', 'Kobe', 'Uji', 'Kamakura', 'Osaka', 'Himeji', 'Fukuoka']

function Cities() {
  const c = useColors()
  const failOnce = useRef(true)
  return (
    <InfiniteList<string, number> keyExtractor={(item) => item} testID="city-feed" style={styles.flex}
      autoLoadMore={false} contentContainerStyle={{ gap: 12, paddingVertical: 6 }}
      loadPage={async ({ cursor, signal }) => {
        await simulateRequest(signal, 400)
        if (cursor === 4 && failOnce.current) {
          failOnce.current = false
          throw new Error('Try again')
        }
        const start = cursor ?? 0
        const end = start + 4
        return { items: places.slice(start, end), nextCursor: end < places.length ? end : null }
      }}
      renderItem={({ item, index }) => (
        <View style={styles.row}>
          <View style={{ width: 68, height: 45, borderRadius: 9, overflow: 'hidden' }}><Landscape variant={index} /></View>
          <Txt style={[styles.flex, styles.title]}>{item}</Txt>
          <Hint tone="sub" style={styles.numeric}>{String(index + 1).padStart(2, '0')}</Hint>
        </View>
      )}
      renderLoading={() => <ActivityIndicator color={c.accent} />}
      renderError={({ retry }) => (
        <View style={{ gap: 8 }}>
          <Hint tone="danger" accessibilityRole="alert">Page unavailable · Simulated error</Hint>
          <Action onPress={retry}>Retry page</Action>
        </View>
      )}
      renderFooter={({ hasMore, items, loadMore, status }) => (
        <View style={{ gap: 10 }}>
          <Hint accessibilityLiveRegion="polite">{items.length + ' of ' + places.length + ' cities'}</Hint>
          {hasMore && <Action secondary disabled={status !== 'idle'} onPress={loadMore}>
            {status === 'idle' ? 'Load four more' : 'Loading…'}
          </Action>}
        </View>
      )} />
  )
}

export function Feed() {
  const c = useColors()
  const { height } = useWindowDimensions()
  const [open, setOpen] = useState(false)
  return (
    <>
      <View style={[styles.row, { gap: 5 }]}>
        {[0, 1, 2].map((variant) => (
          <View key={variant} style={{ flex: 1, height: 80, overflow: 'hidden', borderRadius: 12 }}><Landscape variant={variant} /></View>
        ))}
      </View>
      <Txt style={styles.title}>12 city guides</Txt>
      <Hint>Load four cities at a time. The second page fails once so you can try again. Pull down to refresh.</Hint>
      <Action testID="trigger" onPress={() => setOpen(true)}>Browse guides</Action>
      <Dialog open={open} onOpenChange={setOpen} containerStyle={{ padding: 18 }}>
        <DialogBackdrop style={styles.scrim} />
        <DialogContent style={[styles.sheet, { height: Math.min(570, height * 0.8), backgroundColor: c.panel }]}>
          <View style={styles.between}>
            <Txt style={styles.h2}>City guides</Txt>
            <IconButton label="Close guides" onPress={() => setOpen(false)}><X size={20} color={c.ink} /></IconButton>
          </View>
          <Cities />
        </DialogContent>
      </Dialog>
    </>
  )
}
