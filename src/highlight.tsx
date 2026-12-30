import type { ReactNode } from 'react'
import { Text } from 'react-native'
import type { StyleProp, TextProps, TextStyle } from 'react-native'
import { highlightParts } from './internal/search.js'
import type { HighlightPart } from './internal/search.js'
import { createPart } from './internal/parts.js'

const RootPart = createPart('Highlight.root', 'Text', Text)
const SegmentPart = createPart('Highlight.segment', 'Text', Text)

export { highlightParts }
export type { HighlightPart }
export interface HighlightProps extends Omit<TextProps, 'children'> {
  text: string
  query: string | readonly string[]
  matchStyle?: StyleProp<TextStyle>
  renderPart?: (part: HighlightPart, index: number) => ReactNode
}

export function Highlight({ text, query, matchStyle, renderPart, ...props }: HighlightProps) {
  return (
    <RootPart accessibilityLabel={text} {...props}>
      {highlightParts(text, query).map((part, index) => (
        <SegmentPart key={index} style={part.match ? matchStyle : undefined}>
          {renderPart ? renderPart(part, index) : part.text}
        </SegmentPart>
      ))}
    </RootPart>
  )
}
