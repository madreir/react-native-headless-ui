import { useId } from 'react'
import { View } from 'react-native'
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg'
import { ColorPicker, colorToHex } from '@madreir/react-native-headless-ui/color-picker'
import type { ColorChannel, ColorPickerState } from '@madreir/react-native-headless-ui/color-picker'
import { Pressable } from '@madreir/react-native-headless-ui/pressable'
import { Slider } from '@madreir/react-native-headless-ui/slider'
import { Check } from './icons'
import { Hint, mono, styles, Txt, useColors } from './ui'

const colors = [
  ['Ocean', '#3255D8'], ['Iris', '#8054C4'], ['Peony', '#C43B62'], ['Clay', '#CB5428'],
  ['Pine', '#187762'], ['Midnight', '#191C21'],
]
const labels = { hue: 'Hue', saturation: 'Saturation', brightness: 'Brightness', alpha: 'Opacity' }

function Track({ state, name }: { state: ColorPickerState; name: ColorChannel }) {
  const c = useColors()
  const id = 'channel' + useId().replace(/[^a-z0-9]/gi, '')
  const { channels, channel } = state
  const options = channel(name)
  const stops = name === 'hue' ? ['#ff0000', '#ffff00', '#00ff00', '#00ffff', '#0000ff', '#ff00ff', '#ff0000']
    : [0, 100].map((n) => colorToHex({ ...channels, [name]: n, alpha: 100 }))
  return (
    <View>
      <View style={styles.between}>
        <Hint style={styles.label}>{labels[name]}</Hint>
        <Hint style={styles.numeric}>{Math.round(options.value) + (name === 'hue' ? '°' : '%')}</Hint>
      </View>
      <View style={{ marginHorizontal: 13, justifyContent: 'center' }}>
        <View pointerEvents="none" style={{ position: 'absolute', width: '100%', backgroundColor: c.line, borderRadius: 8 }}>
          <Svg width="100%" height={12} accessible={false}>
            <Defs>
              <LinearGradient id={id} x1={0} y1={0} x2={1} y2={0}>
                {stops.map((color, i) => (
                  <Stop key={i} stopColor={color} stopOpacity={name === 'alpha' ? i : 1} offset={i / (stops.length - 1)} />
                ))}
              </LinearGradient>
            </Defs>
            <Rect width="100%" height={12} rx={6} fill={'url(#' + id + ')'} />
          </Svg>
        </View>
        <Slider accessibilityLabel={labels[name]} testID={'color-' + name} {...options}
          style={{ minHeight: 44 }}
          thumbStyle={{ width: 26, height: 26, borderRadius: 13, marginLeft: -13, backgroundColor: c.panel,
            borderColor: c.ink, borderWidth: 2 }} />
      </View>
    </View>
  )
}

export function Palette() {
  const c = useColors()
  const outline = { borderWidth: 1, borderColor: c.dark ? '#ffffff66' : '#00000026' }
  return (
    <ColorPicker defaultValue={colors[0][1]}>
      {(state) => (
        <>
          <View style={styles.row}>
            <View style={[styles.target, outline, { backgroundColor: state.value, borderRadius: 13 }]} />
            <View style={styles.flex}>
              <Hint>Accent color</Hint>
              <Txt selectable accessibilityLiveRegion="polite" style={[styles.title, { fontFamily: mono }]}>{state.value}</Txt>
            </View>
          </View>
          <View accessibilityRole="radiogroup" style={[styles.between, { gap: 1, flexWrap: 'wrap' }]}>
            {colors.map(([label, hex]) => (
              <Pressable key={hex} style={styles.target} {...state.swatch(hex, label)}>
                <View style={[styles.center, outline, { width: 34, height: 34, backgroundColor: hex, borderRadius: 18 }]}>
                  {state.value === hex && <Check color="#ffffff" size={18} strokeWidth={3} />}
                </View>
              </Pressable>
            ))}
          </View>
          <View style={{ borderTopColor: c.line, borderTopWidth: 1, paddingTop: 13, gap: 3 }}>
            {(['hue', 'saturation', 'brightness', 'alpha'] as const).map((name) => <Track key={name} name={name} state={state} />)}
          </View>
        </>
      )}
    </ColorPicker>
  )
}
