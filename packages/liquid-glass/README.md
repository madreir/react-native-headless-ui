# react-native-headless-ui-liquid-glass

An optional Fabric component that hosts `UITabBarController`. Requires React Native 0.82 or later. Build with Xcode 26 or later to get the system Liquid Glass appearance on iOS 26 and an ordinary system tab bar on older iOS versions. Expo apps use a development build.

```tsx
import { LiquidGlassTabBar } from 'react-native-headless-ui-liquid-glass'

<LiquidGlassTabBar
  tabs={[
    { key: 'home', title: 'Home', systemImage: 'house' },
    { key: 'inbox', title: 'Inbox', systemImage: 'tray', badge: '2' },
  ]}
  minimizeBehavior="onScrollDown"
>
  <Home />
  <Inbox />
</LiquidGlassTabBar>
```

Pass between one and five tab definitions and one child per tab, in the same order. Use `selectedIndex` and `onIndexChange` for controlled selection. The `onTabPress` callback also reports pressing the already selected item. On other platforms the component renders the active child and apps can provide their own tab controls.
