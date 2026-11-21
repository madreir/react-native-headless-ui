import { codegenNativeComponent } from 'react-native'
import type { CodegenTypes, ColorValue, HostComponent, ViewProps } from 'react-native'

type TabItem = Readonly<{
  title: string
  systemImage?: string
  selectedSystemImage?: string
  badge?: string
}>

type SelectionEvent = Readonly<{ index: CodegenTypes.Int32 }>

export interface NativeProps extends ViewProps {
  items: ReadonlyArray<TabItem>
  selectedIndex?: CodegenTypes.WithDefault<CodegenTypes.Int32, 0>
  minimizeBehavior?: CodegenTypes.WithDefault<'automatic' | 'never' | 'onScrollDown' | 'onScrollUp', 'automatic'>
  tintColor?: ColorValue
  onTabSelect?: CodegenTypes.DirectEventHandler<SelectionEvent>
}

export default codegenNativeComponent<NativeProps>('HeadlessLiquidGlassTabBar', {
  excludedPlatforms: ['android'],
}) as HostComponent<NativeProps>
