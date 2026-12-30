import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg'
import { useId } from 'react'

const palettes = [
  ['#ffd19d', '#fff1cf', '#f65439', '#587cbe', '#274987', '#f5f3e7', '#8ca6c8', '#536da0', '#284675', '#13284d'],
  ['#5b87ba', '#e3ead7', '#fff4bd', '#4b9199', '#1d5b68', '#ecfff4', '#78baba', '#448388', '#205663', '#103342'],
  ['#69588d', '#ffbc98', '#ffdfb6', '#93658c', '#513e78', '#ffd6bd', '#d08091', '#985d83', '#5e4378', '#30284e'],
] as const

// Artwork lives in the example. All the layers scale together on small screens.
export function Landscape({ variant = 0 }: { variant?: number }) {
  const [sky, horizon, sun, base, shade, snow, far, water, mid, front] = palettes[variant % palettes.length]
  const id = 'sky' + useId().replace(/[^a-z0-9]/gi, '')
  return (
    <Svg width="100%" height="100%" viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice" accessible={false}>
      <Defs>
        <LinearGradient id={id} x1={0} x2={0} y1={0} y2={1}>
          <Stop offset="0" stopColor={sky} />
          <Stop offset="0.62" stopColor={horizon} />
        </LinearGradient>
      </Defs>
      <Rect width={400} height={200} fill={'url(#' + id + ')'} />
      <Circle cx={308} cy={63} r={39} fill={sun} />
      <Path fill={snow} opacity={0.75} d="M10 60h29q1-5 9-5h22q2-9 17-9h11q6-8 17-8t14 8h15q12 0 16 6h-46q-5 0-5 4h-8q-8 0-11 4zm244 10q5-4 14-4h39q4-6 10-6h10q4-7 12-7h20q6 0 10 5h31v12zM136 30q4-4 13-4h14q-1-3 6-3h9q2-4 8-4q10 0 12 6h15q6 0 10 5z" />
      <Path fill={far} d="M0 94l28-10 14 2 19-9 20 7 11 8 21-4 13 5 19 1 36 16L317 92l18-1 20-9 12-1 15-10 18-3v100H0z" />
      <Path fill={base} d="M43 129l55-18 37-15 28-14 23-16 21-18 7-5 19 1 21 20 12 9 23 14 45 19 58 16-12 15z" />
      <Path fill={shade} d="M222 49l10-4 22 19 12 9 23 14 45 19 52 16-77 5-28-15-33-30 6 14-18-20 1 10-12-20-10 15 3-21z" />
      <Path fill={snow} d="M158 85l28-19 21-18 7-5 19 1 21 20 19 13-20-7 5 8-17-12 2 8-14-14-4 12-5-14-15 18 2-10-25 21 9-15z" />
      <Path fill={far} d="M140 107l36-18-13 12 20-6-3 4 22-13-19 20zM233 94l32 21-23-9 15 10-65-5 27-9z" />
      <Path fill={water} d="M0 117h400v83H0z" />
      <Path fill={horizon} opacity={0.82} d="M74 116h304l-77 3H165zm195 10h75l-32 2h-52zm-74 7h30l37 2h-82zm98 4h32l-14 2h-23zm-18 8h55l-42 2h-17zm-24 13h32l-20 2h-16z" />
      <Path fill={mid} d="M0 74l24 7 24 11 25 4 26 12 26 7 16 8 80 13-221 7zm400 12l-28 15-21 6-15 9-34 5 98 3z" />
      <Path fill={front} d="M0 98q27 3 48 10l15 2 42 13 35 6 36 13 35 7 42 15 28 3 66 23 53 5v10H0zm400 9l-36 17-18 15-27 4-23 13-14 5-54 21 172 18z" />
      {[0, 9, 17, 26, 34, 41, 52, 60, 67, 87, 94, 103, 113, 127, 147, 158, 194, 313, 323, 335, 342, 355, 362, 377, 385, 393, 400].map((x, i) => {
        const height = 8 + ((i * 13) % 17) + (x < 55 || x > 365 ? 20 : 0)
        return <Path key={x} fill={front} d="M0 0l-3.5 9h1.7L-6 16h3l-5 9H8l-5-9h3L2 9h1.5Z"
          transform={'translate(' + x + ' ' + ((x < 250 ? 103 + x / 4 : 117 + (400 - x) / 2) - height) + ') scale(' + height / 23 + ')'} />
      })}
      <G stroke={front} strokeWidth={1.6} strokeLinecap="round" fill="none">
        <Path d="M107 74q5-1 9 3 3-6 9-7m8-3q3 0 6 2 1-3 6-5m-38 0q3-1 6 1 1-3 5-5" />
      </G>
    </Svg>
  )
}

export function Logomark({ color }: { color: string }) {
  return (
    <Svg viewBox="0 0 32 32" width={32} height={32} accessible={false}>
      <Path d="M1 9 16 1l15 8-15 8z" fill={color} />
      <Path d="m1 16 4.5-2.4L16 19l10.5-5.4L31 16l-15 8z" fill={color} />
      <Path d="m1 23 4.5-2.4L16 26l10.5-5.4L31 23l-15 8z" fill={color} />
    </Svg>
  )
}
