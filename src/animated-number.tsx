import { useEffect, useMemo, useRef } from 'react'
import type { ComponentType } from 'react'
import { StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native'
import type { StyleProp, TextInputProps, TextProps, TextStyle, ViewProps } from 'react-native'
import Animated, {
  cancelAnimation, Easing, ReduceMotion, useAnimatedProps, useAnimatedStyle, useSharedValue, withTiming,
} from 'react-native-reanimated'
import type { SharedValue } from 'react-native-reanimated'
import { mod } from './internal/geometry.js'
import { digitSlots, formatIntermediate, numberParts, prepareNumberFormat } from './internal/number-format.js'
import { createPart } from './internal/parts.js'

const AnimatedInput = Animated.createAnimatedComponent(TextInput)

const RootPart = createPart('AnimatedNumber.root', 'View', Animated.View, true)
const RowPart = createPart('AnimatedNumber.row', 'View', View)
const LiteralPart = createPart('AnimatedNumber.literal', 'Text', Text)
const CountLabelPart = createPart('AnimatedNumber.countLabel', 'Text', Text)
const CountPart = createPart('AnimatedNumber.count', 'View', View)
const MeasurePart = createPart('AnimatedNumber.measure', 'Text', Text)
const InputPart = createPart('AnimatedNumber.input', 'TextInput', AnimatedInput, true)
const ViewportPart = createPart('AnimatedNumber.viewport', 'View', View)
const StackPart = createPart('AnimatedNumber.stack', 'View', Animated.View, true)
const DigitPart = createPart('AnimatedNumber.digit', 'Text', Text)

type FontScaling = Pick<TextProps, 'allowFontScaling' | 'maxFontSizeMultiplier'>

export interface AnimatedNumberProps extends ViewProps, FontScaling {
  animatedValue?: SharedValue<number>
  value: number
  mode?: 'count' | 'roll'
  locale?: string | string[]
  formatOptions?: Intl.NumberFormatOptions
  duration?: number
  lineHeight?: number
  textStyle?: StyleProp<TextStyle>
}

const numberStyle = { fontVariant: ['tabular-nums'] } satisfies TextStyle

function hasAnimatedStyle(style: unknown): boolean {
  if (Array.isArray(style)) return style.some(hasAnimatedStyle)
  return typeof style === 'object' && style !== null && 'viewDescriptors' in style
}

export function AnimatedNumber({
  value, mode = 'roll', locale, formatOptions, duration = 360, lineHeight = 28, textStyle, animatedValue,
  allowFontScaling = true, maxFontSizeMultiplier, ...props
}: AnimatedNumberProps) {
  const { fontScale } = useWindowDimensions()
  const scaling = { allowFontScaling, maxFontSizeMultiplier }
  // Text scales its own line height. View height and translation are layout
  // units, so only the digit viewport and its stride need an explicit scale.
  const limit = maxFontSizeMultiplier && maxFontSizeMultiplier >= 1 ? maxFontSizeMultiplier : Infinity
  const stride = Math.ceil(lineHeight * (allowFontScaling ? Math.min(fontScale, limit) : 1))
  const formatter = useMemo(() => new Intl.NumberFormat(locale, formatOptions), [locale, formatOptions])
  const format = useMemo(() => prepareNumberFormat(formatter), [formatter])
  const label = formatter.format(value)
  const previous = useRef(value)
  const direction = value < previous.current ? -1 : value > previous.current ? 1 : 0
  const internalValue = useSharedValue(value)
  const current = animatedValue ?? internalValue
  const synced = useRef<SharedValue<number> | null>(null)
  useEffect(() => {
    const from = previous.current
    previous.current = value
    if (mode === 'roll' && !animatedValue) {
      synced.current = null
      return
    }
    const canTransition = synced.current === current && Number.isFinite(from) && Number.isFinite(value)
    synced.current = current
    current.set(canTransition
      ? withTiming(value, { duration, easing: Easing.out(Easing.cubic), reduceMotion: ReduceMotion.System })
      : value)
  }, [animatedValue, current, duration, mode, value])
  const style = [numberStyle, textStyle, { lineHeight }]
  const Label = hasAnimatedStyle(textStyle) ? Animated.Text : Text
  const canAnimate = Number.isFinite(value)

  return (
    <RootPart {...props} accessible accessibilityLabel={props.accessibilityLabel ?? label}>
      <RowPart
        style={styles.row}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        aria-hidden
        pointerEvents="none"
      >
        {!canAnimate ? <LiteralPart host={Label} {...scaling} style={style}>{label}</LiteralPart> : mode === 'count' ? (
          <CountingNumber value={value} current={current} format={format} label={label} style={style} Label={Label} scaling={scaling} />
        ) : (
          digitSlots(numberParts(formatter, value, format.numerals, format.decimal), format.numerals).map((slot) => slot.digit < 0 ? (
            <CountLabelPart host={Label} key={slot.key} {...scaling} style={style}>{slot.text}</CountLabelPart>
          ) : (
            <RollingDigit key={slot.key} digit={slot.digit} direction={direction} duration={duration} Label={Label}
              lineHeight={stride} numerals={format.numerals} style={style} scaling={scaling} />
          ))
        )}
      </RowPart>
    </RootPart>
  )
}

function CountingNumber({
  value, current, format, label, style, Label, scaling,
}: {
  value: number; current: SharedValue<number>; format: ReturnType<typeof prepareNumberFormat>; label: string; style: StyleProp<TextStyle>
  Label: ComponentType<TextProps>
  scaling: FontScaling
}) {
  const initialLabel = useRef(label).current

  const animatedProps = useAnimatedProps<TextInputProps & { text?: string }>(() => {
    'worklet'
    const rendered = current.get() === value ? label : formatIntermediate(current.get(), format)
    return { text: rendered }
  })

  return (
    <CountPart>
      <MeasurePart host={Label} {...scaling} style={[style, styles.measure]}>{label}</MeasurePart>
      <InputPart
        {...scaling}
        editable={false}
        underlineColorAndroid="transparent"
        defaultValue={initialLabel}
        style={[style, styles.input]}
        animatedProps={animatedProps}
      />
    </CountPart>
  )
}

function RollingDigit({
  digit, direction, duration, lineHeight, numerals, style, Label, scaling,
}: {
  digit: number; direction: number; duration: number; lineHeight: number; numerals: string[]; style: StyleProp<TextStyle>
  Label: ComponentType<TextProps>
  scaling: FontScaling
}) {
  const position = useSharedValue(digit + 10)
  useEffect(() => {
    cancelAnimation(position)
    const current = mod(position.get(), 10) + 10
    const delta = digit - mod(current, 10)
    const forward = mod(delta, 10)
    const backward = -mod(-delta, 10)
    position.set(current)
    position.set(withTiming(current + (direction < 0 ? backward : forward), {
      duration, easing: Easing.out(Easing.cubic), reduceMotion: ReduceMotion.System,
    }))
  }, [digit, direction, duration, position])

  const transform = useAnimatedStyle(() => {
    'worklet'
    return { transform: [{ translateY: -position.get() * lineHeight }] }
  })

  return (
    <ViewportPart style={{ height: lineHeight, overflow: 'hidden' }}>
      <MeasurePart host={Label} {...scaling} style={[style, styles.measure]}>{numerals[digit]}</MeasurePart>
      <StackPart style={[styles.stack, transform]}>
        {Array.from({ length: 30 }, (_, index) => (
          <DigitPart host={Label} key={index} {...scaling} style={[style, styles.digit, { height: lineHeight }]} numberOfLines={1}>
            {numerals[index % 10]}
          </DigitPart>
        ))}
      </StackPart>
    </ViewportPart>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  input: { ...StyleSheet.absoluteFill, padding: 0, margin: 0, borderWidth: 0, includeFontPadding: false },
  measure: { opacity: 0, includeFontPadding: false },
  stack: { position: 'absolute', top: 0, left: 0, right: 0 },
  digit: { includeFontPadding: false, textAlign: 'center' },
})
