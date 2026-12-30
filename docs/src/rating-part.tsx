import { Text } from 'react-native'
import { Parts, usePressableState, type PartProps } from '@madreir/react-native-headless-ui/parts'
import { Rating } from '@madreir/react-native-headless-ui/rating'

function ScoreLabel(props: PartProps<'Rating.label'>) {
  const state = usePressableState()
  return <Text {...props} style={[props.style, { opacity: state?.pressed ? 0.6 : 1 }]} />
}

export function Score() {
  return (
    <Parts components={{ 'Rating.label': ScoreLabel }}>
      <Rating accessibilityLabel="Comfort" defaultValue={3} />
    </Parts>
  )
}
