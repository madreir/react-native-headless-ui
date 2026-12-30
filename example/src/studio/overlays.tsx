import { useRef, useState } from 'react'
import { Keyboard, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Pressable } from '@madreir/react-native-headless-ui/pressable'
import { Dialog, DialogBackdrop, DialogClose, DialogContent } from '@madreir/react-native-headless-ui/dialog'
import { AlertDialog } from '@madreir/react-native-headless-ui/alert-dialog'
import { Menu } from '@madreir/react-native-headless-ui/menu'
import { Popover } from '@madreir/react-native-headless-ui/popover'
import { Tooltip } from '@madreir/react-native-headless-ui/tooltip'
import { ReanimatedDrawer } from '@madreir/react-native-headless-ui/reanimated/drawer'
import { Drawer } from '@madreir/react-native-headless-ui/drawer'
import { ToastProvider, useToast } from '@madreir/react-native-headless-ui/toast'
import { BottomSheetBackdrop, BottomSheetModal, BottomSheetScrollView } from '@madreir/react-native-headless-ui/bottom-sheet'
import type { BottomSheetModalMethods } from '@madreir/react-native-headless-ui/bottom-sheet'
import { ActionSheet } from '@madreir/react-native-headless-ui/action-sheet'
import { Command } from '@madreir/react-native-headless-ui/command'
import { ImageViewer } from '@madreir/react-native-headless-ui/image-viewer'
import { Action, Hint, IconButton, Option, stations, styles, Txt, useColors, useControlStyles } from './ui'
import { ChevronLeft, ChevronRight, CircleCheck, CircleHelp, Ellipsis, MapPin, X } from './icons'
import { Landscape } from './Landscape'
import { simulateRequest } from './simulate'

function useOverlay() {
  const c = useColors()
  const { modal, trigger } = useControlStyles()
  return {
    modal: [modal, { width: '90%' as const }],
    label: [styles.title, { color: c.panel }],
    triggerProps: { testID: 'trigger', style: trigger },
  }
}

function Details() {
  const { modal, label, triggerProps } = useOverlay()
  return (
    <Dialog triggerProps={triggerProps} trigger={<Txt style={label}>View ticket</Txt>} animationType="fade">
      <DialogBackdrop style={styles.scrim} />
      <DialogContent style={modal}>
        <Txt tone="accent" style={styles.kicker}>SHINKANSEN · 09:30</Txt>
        <Txt style={styles.h2}>Tokyo → Kyoto</Txt>
        <Txt tone="sub">Car 6 · Window seat 12A</Txt>
        <DialogClose testID="close-dialog" style={triggerProps.style}><Txt style={label}>Done</Txt></DialogClose>
      </DialogContent>
    </Dialog>
  )
}

function Remove() {
  const { modal, label, triggerProps } = useOverlay()
  const [deleted, setDeleted] = useState(false)
  if (deleted) return <Action testID="undo" secondary onPress={() => setDeleted(false)}>Restore draft</Action>
  return (
    <AlertDialog title="Delete draft?" triggerProps={triggerProps} trigger={<Txt style={label}>Delete draft</Txt>}
      contentStyle={modal} backdropStyle={styles.scrim}
      onConfirm={async (signal) => { await simulateRequest(signal, 450); setDeleted(true) }}>
      {({ cancel, confirm, pending }) => (
        <>
          <Txt style={styles.h2}>Delete draft?</Txt>
          <Txt tone="sub">This removes the draft from this preview.</Txt>
          <View style={styles.row}>
            <Action style={styles.flex} disabled={pending} onPress={cancel} secondary>Cancel</Action>
            <Action style={styles.flex} disabled={pending} testID="confirm" onPress={confirm} danger>
              {pending ? 'Deleting…' : 'Delete'}
            </Action>
          </View>
        </>
      )}
    </AlertDialog>
  )
}

function SortMenu() {
  const c = useColors()
  const insets = useSafeAreaInsets()
  const [sort, setSort] = useState('Distance')
  return (
    <View style={styles.between}>
      <Txt style={styles.title}>Sort by · {sort}</Txt>
      <Menu items={['Distance', 'Rating', 'Price', 'Popularity'].map((label, index) => ({
        id: label, label, checked: sort === label, disabled: index === 3,
      }))} insets={insets} align="end" trigger={<Ellipsis size={22} color={c.ink} />}
        triggerProps={{ testID: 'trigger', accessibilityLabel: 'Sort options', style: [styles.target, { backgroundColor: c.inset }] }}
        onSelect={(item) => setSort(item.label)}
        contentStyle={{ backgroundColor: c.panel, borderRadius: 16, padding: 8, width: 215 }}
        backdropStyle={{ backgroundColor: 'rgba(0,0,0,0.2)' }}
        itemStyle={({ pressed }) => [styles.option, pressed && { backgroundColor: c.inset }]}
        renderItem={(item) => <Option {...item} selected={item.checked} />} />
    </View>
  )
}

function Info() {
  const c = useColors()
  const insets = useSafeAreaInsets()
  const { label, triggerProps } = useOverlay()
  return (
    <Popover triggerProps={triggerProps} trigger={<Txt style={label}>Fare details</Txt>} insets={insets} gap={10}
      contentStyle={{ backgroundColor: c.panel, width: 268, borderRadius: 20, padding: 18, gap: 12 }}
      backdropStyle={{ backgroundColor: 'rgba(0,0,0,0.25)' }}>
      {({ close }) => (
        <>
          <Txt style={styles.title}>Flexible ticket</Txt>
          <Txt tone="sub">Change trains up to 30 minutes before departure.</Txt>
          <Action secondary onPress={close}>Got it</Action>
        </>
      )}
    </Popover>
  )
}

function Tip() {
  const c = useColors()
  return (
    <Tooltip label="Includes one carry-on bag" duration={10000}
      triggerProps={{ testID: 'trigger', style: [styles.control, { backgroundColor: c.inset }] }}
      trigger={<><CircleHelp size={20} color={c.ink} /><Txt style={styles.title}>Hold for details</Txt></>}
      textStyle={[styles.label, { color: c.panel }]}
      contentStyle={{ borderRadius: 12, padding: 13, backgroundColor: c.ink }} />
  )
}

function Destinations({ animated = false }: { animated?: boolean }) {
  const Panel = animated ? ReanimatedDrawer : Drawer
  const c = useColors()
  const insets = useSafeAreaInsets()
  const [open, setOpen] = useState(false)
  const [current, setCurrent] = useState('Kyoto')
  return (
    <>
      <Txt style={styles.title}>Guide · {current}</Txt>
      <Action testID="trigger" onPress={() => setOpen(true)}>Choose a guide</Action>
      <Panel open={open} onOpenChange={setOpen} width="77%" accessibilityLabel="City guides" backdropStyle={styles.scrim}
        style={{ padding: 19, paddingTop: insets.top + 10, paddingBottom: insets.bottom + 18, gap: 10, backgroundColor: c.panel }}>
        {({ close }) => (
          <>
            <View style={styles.between}>
              <Txt style={styles.h2}>City guides</Txt>
              <IconButton label="Close drawer" onPress={close}><X size={20} color={c.ink} /></IconButton>
            </View>
            <View style={{ aspectRatio: 2, borderRadius: 16, overflow: 'hidden' }}><Landscape variant={1} /></View>
            {stations.map(({ label }) => (
              <Pressable key={label} onPress={() => { setCurrent(label); close() }}
                style={[styles.option, { backgroundColor: label === current ? c.tint : c.inset }]}>
                <Option label={label} selected={label === current} />
              </Pressable>
            ))}
          </>
        )}
      </Panel>
    </>
  )
}

function Notifications() {
  const queue = useToast()
  return (
    <View style={{ paddingBottom: 72 }}>
      <Action testID="trigger" onPress={() => { queue.show('Map downloaded'); queue.show('Ready offline') }}>Queue two messages</Action>
    </View>
  )
}

function ToastExample() {
  const c = useColors()
  return (
    <ToastProvider duration={3400} viewportStyle={{ bottom: 18, left: 18, right: 18 }}
      renderToast={({ title, dismiss, resume, pause }) => (
        <Pressable accessibilityLabel={title + ', dismiss'} onPressIn={pause} onPressOut={resume}
          onPress={dismiss} style={[styles.row, { borderRadius: 15, padding: 14, backgroundColor: c.mint }]}>
          <CircleCheck size={18} color={c.green} />
          <Txt tone="green" style={[styles.flex, styles.label]}>{title}</Txt><X color={c.green} size={16} />
        </Pressable>
      )}>
      <Notifications />
    </ToastProvider>
  )
}

function useSheetStyles() {
  const c = useColors()
  return {
    backgroundStyle: { backgroundColor: c.panel, borderTopLeftRadius: 27, borderTopRightRadius: 27 },
    handleIndicatorStyle: { height: 5, width: 46, borderRadius: 5, backgroundColor: c.line },
    handleStyle: { paddingVertical: 15 },
  }
}

function Sheet() {
  const sheet = useRef<BottomSheetModalMethods>(null)
  const c = useColors()
  const [city, setCity] = useState('Tokyo')
  const insets = useSafeAreaInsets()
  return (
    <>
      <Txt style={styles.title}>Arrival · {city}</Txt>
      <Action onPress={() => sheet.current?.present()} testID="trigger">Browse stations</Action>
      <BottomSheetModal ref={sheet} snapPoints={['44%', '82%']} enableDynamicSizing={false} enablePanDownToClose
        {...useSheetStyles()} backdropComponent={BottomSheetBackdrop}>
        <BottomSheetScrollView contentContainerStyle={{ padding: 21, gap: 9, paddingBottom: insets.bottom + 20 }}>
          <View style={styles.between}>
            <Txt style={styles.h2}>Arrival station</Txt>
            <IconButton label="Close stations" onPress={() => sheet.current?.dismiss()}><X color={c.ink} size={22} /></IconButton>
          </View>
          {[...stations.map((item) => item.label), 'Nagano', 'Kobe', 'Himeji', 'Nikko', 'Uji', 'Kamakura'].map((label) => (
            <Pressable key={label} style={[styles.option, { minHeight: 55, backgroundColor: label === city ? c.tint : c.inset }]}
              onPress={() => { setCity(label); sheet.current?.dismiss() }}>
              <Option label={label} selected={label === city} icon={<MapPin size={18} color={c.sub} />} />
            </Pressable>
          ))}
        </BottomSheetScrollView>
      </BottomSheetModal>
    </>
  )
}

function Actions() {
  const c = useColors()
  const insets = useSafeAreaInsets()
  const [open, setOpen] = useState(false)
  const [status, setStatus] = useState('Trip draft')
  return (
    <>
      <Txt style={styles.title}>{status}</Txt>
      <Action testID="trigger" onPress={() => setOpen(true)}>Trip actions</Action>
      <ActionSheet open={open} onOpenChange={setOpen} title="Trip actions" titleStyle={[styles.h2, { color: c.ink }]}
        sheetProps={useSheetStyles()} cancelLabel="Cancel"
        contentStyle={{ padding: 20, gap: 8, paddingBottom: insets.bottom + 18 }}
        itemStyle={({ pressed }) => [styles.control, { backgroundColor: pressed ? c.line : c.inset }]}
        labelStyle={({ destructive, disabled }) => [styles.title, { color: destructive ? c.danger : c.ink, opacity: disabled ? 0.45 : 1 }]}
        actions={[
          { id: 'copy', label: 'Duplicate', onSelect: () => setStatus('Draft duplicated') },
          { id: 'share', label: 'Share', disabled: true, onSelect: () => {} },
          { id: 'delete', label: 'Remove', destructive: true, onSelect: () => setStatus('Draft removed') },
        ]} />
    </>
  )
}

function QuickActions() {
  const c = useColors()
  const { input, option } = useControlStyles()
  const [picked, setPicked] = useState('')
  return (
    <>
      <Command accessibilityLabel="Find a command" items={[
        { id: 'map', group: 'Explore', label: 'Open map', keywords: ['navigate'] },
        { id: 'rail', group: 'Explore', label: 'Find a train' },
        { id: 'save', group: 'Trip', label: 'Save itinerary' },
        { id: 'share', group: 'Trip', label: 'Share trip', disabled: true },
      ]}
        onSelect={({ label }) => { setPicked(label); Keyboard.dismiss() }}
        searchProps={{ testID: 'command', style: input, placeholder: 'Type a command', placeholderTextColor: c.faint,
          clearStyle: styles.target, renderClear: <X size={17} color={c.sub} /> }}
        itemStyle={option} renderGroup={(group) => <Hint style={{ marginTop: 16, marginBottom: 4 }}>{group}</Hint>}
        renderItem={(item, state) => <Option label={item.label} disabled={state.disabled} selected={picked === item.label} />}
        renderEmpty={() => <Hint style={{ paddingVertical: 16 }}>No matching commands</Hint>} />
      <Hint>Selected · {picked || 'None'}</Hint>
    </>
  )
}

function Gallery() {
  const [open, setOpen] = useState(false)
  const [index, setIndex] = useState(0)
  const insets = useSafeAreaInsets()
  const images = ['Morning', 'Noon', 'Dusk'].map((label) => ({ id: label, label }))
  return (
    <>
      <Pressable accessibilityLabel="Open gallery" testID="trigger" onPress={() => setOpen(true)}
        style={{ aspectRatio: 2, borderRadius: 16, overflow: 'hidden' }}><Landscape variant={index} /></Pressable>
      <Hint>Tap to open the gallery. Swipe down to close.</Hint>
      <ImageViewer open={open} onOpenChange={setOpen} images={images} index={index} onIndexChange={setIndex}
        style={{ backgroundColor: '#0e1119' }}
        renderImage={(_, i) => <View style={[styles.flex, styles.center]}><View style={{ width: '100%', aspectRatio: 2 }}><Landscape variant={i} /></View></View>}
        renderControls={({ previous, next, item, close, scale }) => (
          <>
            <View style={[styles.between, { position: 'absolute', top: insets.top + 10, left: 20, right: 20 }]}>
              <Txt style={[styles.title, { color: 'white' }]}>{item.label} · {Math.round(scale * 100)}%</Txt>
              <IconButton quiet label="Close gallery" onPress={close}><X size={22} color="white" /></IconButton>
            </View>
            <View style={[styles.between, { paddingHorizontal: 20, paddingBottom: insets.bottom + 18 }]}>
              <IconButton quiet label="Previous image" onPress={previous}><ChevronLeft size={24} color={index ? 'white' : '#696b70'} /></IconButton>
              <Txt style={{ color: 'white' }}>{index + 1} / 3</Txt>
              <IconButton quiet label="Next image" onPress={next}><ChevronRight size={24} color={index < 2 ? 'white' : '#696b70'} /></IconButton>
            </View>
          </>
        )} />
    </>
  )
}

export const overlays = {
  dialog: Details, 'alert-dialog': Remove, menu: SortMenu, popover: Info, tooltip: Tip, drawer: Destinations, 'reanimated/drawer': () => <Destinations animated />,
  toast: ToastExample, 'bottom-sheet': Sheet, 'action-sheet': Actions, command: QuickActions, 'image-viewer': Gallery,
}
