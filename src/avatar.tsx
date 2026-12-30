import { useState } from 'react'
import type { ReactNode } from 'react'
import { Image, StyleSheet, Text, View } from 'react-native'
import type { ImageProps, ImageSourcePropType, ImageURISource, StyleProp, TextStyle, ViewProps } from 'react-native'
import { createPart } from './internal/parts.js'

const RootPart = createPart('Avatar.root', 'View', View)
const FallbackPart = createPart('Avatar.fallback', 'Text', Text)
const ImagePart = createPart('Avatar.image', 'Image', Image)

export type AvatarStatus = 'loading' | 'loaded' | 'error' | 'empty'
export interface AvatarProps extends Omit<ViewProps, 'children'> {
  name: string
  source?: ImageSourcePropType
  imageProps?: Omit<ImageProps, 'source'>
  textStyle?: StyleProp<TextStyle>
  renderFallback?: (state: { initials: string; status: Exclude<AvatarStatus, 'loaded'> }) => ReactNode
}

export function initialsFor(name: string) {
  const words = name.trim().split(/\s+/)
  const first = Array.from(words[0])[0] ?? ''
  const last = words.length > 1 ? Array.from(words[words.length - 1])[0] : ''
  return (first + last).toLocaleUpperCase()
}

export function Avatar({ name, source, imageProps, textStyle, renderFallback, ...props }: AvatarProps) {
  const key = typeof source === 'number' ? String(source)
    : Array.isArray(source) ? source.map((item) => item.uri).join('|') : (source as ImageURISource | undefined)?.uri
  return (
    <RootPart accessible accessibilityRole="image" accessibilityLabel={name} {...props}>
      <Portrait key={key} {...{ name, source, imageProps, textStyle, renderFallback }} />
    </RootPart>
  )
}

function Portrait({ name, source, imageProps, textStyle, renderFallback }: AvatarProps) {
  const [status, setStatus] = useState<AvatarStatus>(source ? 'loading' : 'empty')
  const initials = initialsFor(name)
  return (
    <>
      {status !== 'loaded' && (renderFallback
        ? renderFallback({ initials, status })
        : <FallbackPart style={textStyle}>{initials}</FallbackPart>)}
      {source && status !== 'error' ? (
        <ImagePart
          {...imageProps} source={source} accessible={false}
          style={[StyleSheet.absoluteFill, { width: '100%', height: '100%' }, imageProps?.style]}
          onLoad={(event) => { setStatus('loaded'); imageProps?.onLoad?.(event) }}
          onError={(event) => { setStatus('error'); imageProps?.onError?.(event) }}
        />
      ) : null}
    </>
  )
}
