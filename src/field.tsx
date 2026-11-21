import { useId } from 'react'
import { Platform, Text, TextInput, View } from 'react-native'
import type { StyleProp, TextInputProps, TextStyle, ViewStyle } from 'react-native'

export interface FieldProps {
  label: string
  description?: string
  error?: string
  style?: StyleProp<ViewStyle>
  labelStyle?: StyleProp<TextStyle>
  descriptionStyle?: StyleProp<TextStyle>
  errorStyle?: StyleProp<TextStyle>
  inputProps?: TextInputProps
  renderInput?: (props: TextInputProps) => React.ReactNode
}

export function Field({
  label, description, error, style, labelStyle, descriptionStyle, errorStyle,
  inputProps, renderInput,
}: FieldProps) {
  const id = useId()
  const labelId = id + '-label'
  const descriptionId = id + '-description'
  const errorId = id + '-error'
  const describedBy = [description && descriptionId, error && errorId].filter(Boolean).join(' ')
  const props: TextInputProps = {
    accessibilityHint: [description, error].filter(Boolean).join('. ') || undefined,
    ...(Platform.OS === 'android' ? { accessibilityLabelledBy: labelId } : { accessibilityLabel: label }),
    ...(Platform.OS === 'web'
      ? { 'aria-labelledby': labelId, 'aria-describedby': describedBy || undefined, 'aria-invalid': Boolean(error) }
      : {}),
    ...inputProps,
  }

  return (
    <View style={style}>
      <Text nativeID={labelId} style={labelStyle}>{label}</Text>
      {renderInput ? renderInput(props) : <TextInput {...props} />}
      {description ? <Text nativeID={descriptionId} style={descriptionStyle}>{description}</Text> : null}
      {error ? (
        <Text nativeID={errorId} accessibilityRole="alert" accessibilityLiveRegion="polite" style={errorStyle}>
          {error}
        </Text>
      ) : null}
    </View>
  )
}
