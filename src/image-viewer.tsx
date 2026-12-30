import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { I18nManager, Image, Modal, Text, View } from 'react-native'
import type { ImageSourcePropType, StyleProp, ViewStyle } from 'react-native'
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler'
import { runOnJS } from 'react-native-worklets'
import { Pressable } from './pressable.js'
import { ZoomView } from './zoom-view.js'
import { clamp } from './internal/geometry.js'
import { useControllableState } from './internal/state.js'
import { createPart } from './internal/parts.js'

const ViewportPart = createPart('ImageViewer.viewport', 'View', View)
const ImagePart = createPart('ImageViewer.image', 'Image', Image)
const ControlsPart = createPart('ImageViewer.controls', 'View', View)
const PreviousLabelPart = createPart('ImageViewer.previousLabel', 'Text', Text)
const CounterPart = createPart('ImageViewer.counter', 'Text', Text)
const NextLabelPart = createPart('ImageViewer.nextLabel', 'Text', Text)
const CloseLabelPart = createPart('ImageViewer.closeLabel', 'Text', Text)

export interface ViewerImage {
  id: string
  label: string
  source?: ImageSourcePropType
}
export interface ImageViewerState<Item> {
  item: Item
  index: number
  count: number
  scale: number
  close: () => void
  previous: () => void
  next: () => void
}
export interface ImageViewerProps<Item extends ViewerImage = ViewerImage> {
  images: readonly Item[]
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  index?: number
  defaultIndex?: number
  onIndexChange?: (index: number) => void
  maxScale?: number
  style?: StyleProp<ViewStyle>
  renderImage?: (item: Item, index: number) => ReactNode
  renderControls?: (state: ImageViewerState<Item>) => ReactNode
}

export function ImageViewer<Item extends ViewerImage>({
  images, open, defaultOpen = false, onOpenChange, index, defaultIndex = 0, onIndexChange,
  maxScale, style, renderImage, renderControls,
}: ImageViewerProps<Item>) {
  const [visible, setVisible] = useControllableState(open, defaultOpen, onOpenChange)
  const [position, setPosition] = useControllableState(index, defaultIndex, onIndexChange)
  const count = images.length
  const active = clamp(Number.isFinite(position) ? Math.trunc(position) : 0, 0, count - 1)
  const item = images[active]
  const [scale, setScale] = useState(1)
  useEffect(() => { setScale(1) }, [visible, item?.id])
  useEffect(() => {
    if (!count) setVisible(false)
  }, [count, visible, setVisible])

  if (!visible || !item) return null
  const close = () => setVisible(false)
  const previous = () => { if (active > 0) setPosition(active - 1) }
  const next = () => { if (active < count - 1) setPosition(active + 1) }
  const direction = I18nManager.isRTL ? -1 : 1
  const swipe = Gesture.Pan().enabled(scale <= 1).maxPointers(1).minDistance(14)
    .onEnd((event, success) => {
      'worklet'
      if (!success) return
      const x = event.translationX * direction
      const y = event.translationY
      if (y > 90 && y > Math.abs(x)) runOnJS(close)()
      else if (Math.abs(x) > 48 && Math.abs(x) > Math.abs(y)) {
        if (x < 0) runOnJS(next)()
        else runOnJS(previous)()
      }
    })
  return (
    <Modal transparent visible onRequestClose={close}>
      <GestureHandlerRootView style={[{ flex: 1 }, style]} accessibilityViewIsModal onAccessibilityEscape={close}>
        <GestureDetector gesture={swipe}>
          <ViewportPart collapsable={false} style={{ flex: 1 }}>
            <ZoomView key={item.id} accessibilityLabel={item.label} style={{ flex: 1 }} maxScale={maxScale} onScaleChange={setScale}>
              {renderImage ? renderImage(item, active) : (
                <ImagePart source={item.source} resizeMode="contain" style={{ width: '100%', height: '100%' }} />
              )}
            </ZoomView>
          </ViewportPart>
        </GestureDetector>
        {renderControls ? renderControls({ item, index: active, count, scale, close, previous, next }) : (
          <ControlsPart style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Pressable part="ImageViewer.previous" disabled={!active} onPress={previous}><PreviousLabelPart>Previous</PreviousLabelPart></Pressable>
            <CounterPart accessibilityLiveRegion="polite">{active + 1} / {count}</CounterPart>
            <Pressable part="ImageViewer.next" disabled={active + 1 === count} onPress={next}><NextLabelPart>Next</NextLabelPart></Pressable>
            <Pressable part="ImageViewer.close" onPress={close}><CloseLabelPart>Close</CloseLabelPart></Pressable>
          </ControlsPart>
        )}
      </GestureHandlerRootView>
    </Modal>
  )
}
