# React Native Headless UI

Unstyled controls, overlays, motion, and gestures for React Native. The components handle interaction and expose state for styling with your own design system. Each feature has its own typed import path, such as `react-native-headless-ui/checkbox`.

[API reference](docs/public/api.md) · [Mobile demo](example/README.md) · [Contributing](CONTRIBUTING.md) · [LLM reference](docs/public/llms.txt)

![Carousel demo with custom cards, pagination dots, and navigation buttons](docs/src/media/carousel.webp)

## Install from source

The core package requires React 19 and React Native 0.79 or later. This checkout builds version `0.1.0`. The package on npm under the same name exposes an earlier API. Build a tarball to use the API documented here.

Use Node.js 22.13 or a later 22.x release to build the package.

```sh
git clone https://github.com/denbka/react-native-headless-ui.git
cd react-native-headless-ui
npm ci
npm pack
```

Run `npm install` with the generated tarball from your app's directory.

```sh
npm install /path/to/react-native-headless-ui/react-native-headless-ui-0.1.0.tgz
```

## Quick start

`Checkbox` supplies the accessibility role and checked state. Its style and render functions receive the current state, so the same component can use different visuals in different parts of your app. For controlled state, pass `checked` and `onCheckedChange`.

```tsx
import { Text } from 'react-native'
import { Checkbox } from 'react-native-headless-ui/checkbox'

export function EmailAlerts() {
  return (
    <Checkbox
      accessibilityLabel="Email alerts"
      style={({ checked, pressed }) => ({
        alignSelf: 'flex-start',
        backgroundColor: checked === true ? '#e0e7ff' : '#f4f4f5',
        borderRadius: 8,
        opacity: pressed ? 0.7 : 1,
        padding: 12,
      })}
    >
      {({ checked }) => <Text>Email alerts {checked === true ? 'on' : 'off'}</Text>}
    </Checkbox>
  )
}
```

## Features

| Area | Public import subpaths |
| --- | --- |
| Controls | `pressable`, `field`, `checkbox`, `switch`, `radio-group`, `toggle-group`, `select`, `combobox`, `slider` |
| Navigation and disclosure | `tabs`, `segmented-control`, `carousel`, `accordion` |
| Overlays | `dialog`, `bottom-sheet`, `action-sheet` |
| Motion | `animated-number`, `press-feedback`, `presence`, `collapse`, `parallax`, `scroll-progress` |
| Gestures | `swipeable`, `drag-to-snap` |

`BottomSheet` supports Gorhom-style snap points, imperative controls, modal presentation, and integrated scrollables. The API reference lists the supported props and methods. [Bottom Sheet API](docs/public/api.md#bottom-sheet)

### Animation and gesture dependencies

| Entries | Additional peer dependencies |
| --- | --- |
| `accordion`, `animated-number`, `collapse` | Reanimated 4 and Worklets |
| `action-sheet`, `bottom-sheet`, `drag-to-snap`, `slider`, `swipeable` | Reanimated 4, Worklets, and Gesture Handler 2 |
| All other core entries | None |

Reanimated 4 requires the React Native New Architecture. For Expo, use `npx expo install react-native-reanimated react-native-worklets` and add `react-native-gesture-handler` with Expo if you use gestures. For React Native CLI, choose compatible Reanimated and Worklets versions and put `react-native-worklets/plugin` last in your Babel plugins. Wrap the app in `GestureHandlerRootView` for gesture features. [Reanimated setup](https://docs.swmansion.com/react-native-reanimated/docs/fundamentals/getting-started/) · [Compatibility](https://docs.swmansion.com/react-native-reanimated/docs/guides/compatibility/) · [Gesture Handler setup](https://docs.swmansion.com/react-native-gesture-handler/docs/2.x/fundamentals/installation/)

### Liquid Glass tab bar

`react-native-headless-ui-liquid-glass` is a separate package that wraps UIKit's `UITabBarController`. It requires React Native 0.82 or later with the New Architecture. Build with Xcode 26 or later for the system Liquid Glass appearance on iOS 26. Expo apps need a native development build.

Build the optional package with `npm pack --workspace packages/liquid-glass` and install the resulting tarball in your app. [Liquid Glass API and example](packages/liquid-glass/README.md)

## Run the demos

After `npm ci`, use `npm run docs:dev` to open the interactive React Native Web playground. Use `npm run demo:ios` or `npm run demo:android` to build the Expo app for a simulator or emulator. The iOS demo includes the native Liquid Glass tab bar. [Mobile demo setup](example/README.md)

Before submitting changes, run the TypeScript, unit, Metro bundle, and documentation checks.

```sh
npm run typecheck
npm test
npm run test:bundle
npm run docs:build
```

## License

[MIT](LICENSE)
