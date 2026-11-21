import { useEffect, useMemo, useRef } from 'react'
import { StyleSheet, Text, TextInput, View } from 'react-native'
import type { StyleProp, TextInputProps, TextStyle, ViewProps } from 'react-native'
import Animated, {
  cancelAnimation, Easing, ReduceMotion, useAnimatedProps, useAnimatedStyle, useSharedValue, withTiming,
} from 'react-native-reanimated'
import { mod } from './internal/geometry.js'
import { digitSlots, formatIntermediate, numberParts, prepareNumberFormat } from './internal/number-format.js'

const AnimatedInput = Animated.createAnimatedComponent(TextInput)

export interface AnimatedNumberProps extends ViewProps {
  value: number
  mode?: 'count' | 'roll'
  locale?: string | string[]
  formatOptions?: Intl.NumberFormatOptions
  duration?: number
  lineHeight?: number
  textStyle?: StyleProp<TextStyle>
}

const numberStyle = { fontVariant: ['tabular-nums'] } satisfies TextStyle

export function AnimatedNumber({
  value, mode = 'roll', locale, formatOptions, duration = 360, lineHeight = 28, textStyle, ...props
}: AnimatedNumberProps) {
  const formatter = useMemo(() => new Intl.NumberFormat(locale, formatOptions), [locale, formatOptions])
  const format = useMemo(() => prepareNumberFormat(formatter), [formatter])
  const label = formatter.format(value)
  const previous = useRef(value)
  const direction = value < previous.current ? -1 : value > previous.current ? 1 : 0
  useEffect(() => { previous.current = value }, [value])
  const style = [numberStyle, textStyle, { lineHeight }]
  const canAnimate = Number.isFinite(value)

  return (
    <View {...props} accessible accessibilityLabel={props.accessibilityLabel ?? label}>
      <View
        style={styles.row}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        aria-hidden
        pointerEvents="none"
      >
        {!canAnimate ? <Text style={style}>{label}</Text> : mode === 'count' ? (
          <CountingNumber value={value} duration={duration} format={format} label={label} style={style} />
        ) : (
          digitSlots(numberParts(formatter, value, format.numerals, format.decimal), format.numerals).map((slot) => slot.digit < 0 ? (
            <Text key={slot.key} style={style}>{slot.text}</Text>
          ) : (
            <RollingDigit key={slot.key} digit={slot.digit} direction={direction} duration={duration}
              lineHeight={lineHeight} numerals={format.numerals} style={style} />
          ))
        )}
      </View>
    </View>
  )
}

function CountingNumber({
  value, duration, format, label, style,
}: {
  value: number; duration: number; format: ReturnType<typeof prepareNumberFormat>; label: string; style: StyleProp<TextStyle>
}) {
  const current = useSharedValue(value)
  const initialLabel = useRef(label).current
  useEffect(() => {
    current.set(withTiming(value, { duration, easing: Easing.out(Easing.cubic), reduceMotion: ReduceMotion.System }))
  }, [current, duration, value])

  const animatedProps = useAnimatedProps<TextInputProps & { text?: string }>(() => {
    'worklet'
    const rendered = current.get() === value ? label : formatIntermediate(current.get(), format)
    return { text: rendered }
  })

  return (
    <View>
      <Text style={[style, styles.measure]}>{label}</Text>
      <AnimatedInput
        editable={false}
        underlineColorAndroid="transparent"
        defaultValue={initialLabel}
        style={[style, styles.input]}
        animatedProps={animatedProps}
      />
    </View>
  )
}

function RollingDigit({
  digit, direction, duration, lineHeight, numerals, style,
}: {
  digit: number; direction: number; duration: number; lineHeight: number; numerals: string[]; style: StyleProp<TextStyle>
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
    <View style={{ height: lineHeight, overflow: 'hidden' }}>
      <Text style={[style, styles.measure]}>{numerals[digit]}</Text>
      <Animated.View style={[styles.stack, transform]}>
        {Array.from({ length: 30 }, (_, index) => (
          <Text key={index} style={[style, styles.digit, { height: lineHeight }]} numberOfLines={1}>
            {numerals[index % 10]}
          </Text>
        ))}
      </Animated.View>
    </View>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  input: { ...StyleSheet.absoluteFill, padding: 0, margin: 0, borderWidth: 0, includeFontPadding: false },
  measure: { opacity: 0, includeFontPadding: false },
  stack: { position: 'absolute', top: 0, left: 0, right: 0 },
  digit: { includeFontPadding: false, textAlign: 'center' },
})
