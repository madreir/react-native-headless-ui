# react-native-headless-ui-liquid-glass

[Documentation](https://madreir.github.io/react-native-headless-ui/) · [Release archives](https://github.com/madreir/react-native-headless-ui/releases/tag/v2.0.0-rc.1)

An optional Fabric component that hosts `UITabBarController`. Requires React Native 0.82 or later. Build with Xcode 26 or later to get the system Liquid Glass appearance on iOS 26 and an ordinary system tab bar on older iOS versions. Expo apps use a development build.

Install the release archive with `npm install ./react-native-headless-ui-liquid-glass-2.0.0-rc.1.tgz` or pin `react-native-headless-ui-liquid-glass@2.0.0-rc.1` for a registry installation. Rebuild the native app after installation.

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

Pass a Reanimated `SharedValue<number>` to `animatedIndex` to observe the committed tab index from a worklet. The tab bar's own transition is rendered by UIKit.
