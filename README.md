# React Native Headless UI

Build iOS and Android interfaces with 64 unstyled React Native component families. Bring your own colors, typography, icons and spacing. The library handles state, gestures and accessibility and exposes a typed import path for each feature. No global theme provider is required.

[Documentation](https://madreir.github.io/react-native-headless-ui/) · [Руководство](https://madreir.github.io/react-native-headless-ui/ru/) · [Deutsch](https://madreir.github.io/react-native-headless-ui/de/) · [Component recipes](docs/public/components.md) · [Компоненты на русском](docs/public/components.ru.md) · [API](docs/public/api.md) · [Mobile demo](example/README.md) · [MCP setup](docs/public/mcp.md) · [Contributing](CONTRIBUTING.md) · [LLM reference](docs/public/llms.txt)

<p>
  <img src="example/screenshots/catalog.png" width="30%" alt="Mobile component catalog">
  <img src="example/screenshots/trip.png" width="30%" alt="Trip planner composed from headless controls">
  <img src="example/screenshots/dates.png" width="30%" alt="A date range picker styled by the demo app">
</p>

## Install the release candidate

The core package requires React 19 and React Native 0.79 or later. Download the core archive from [GitHub Releases](https://github.com/madreir/react-native-headless-ui/releases/tag/v2.0.0-rc.1) and install it in your app.

```sh
npm install ./react-native-headless-ui-2.0.0-rc.1.tgz
```

For installation from the npm registry, pin `react-native-headless-ui@2.0.0-rc.1`. The earlier `1.0.0` package has a different API. [Migration guide](https://madreir.github.io/react-native-headless-ui/migration/)

### Build from source

Use Node.js 22.13 or a later 22.x release. From the root of this checkout, run the following commands.

```sh
npm ci
npm pack
```

Run `npm install` with the generated tarball from your app's directory.

```sh
npm install /path/to/react-native-headless-ui/react-native-headless-ui-2.0.0-rc.1.tgz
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

Add `animation={useAnimatedState(...)}` to animate the same Checkbox with Reanimated. Use the shared state to interpolate colors, opacity, or transforms and keep the render function for the label. [Animated Checkbox and component support](docs/public/api.md#reanimated)

### Use your own native controls

If you already have a button in your design system, spread `buttonProps` on it. The hook supplies the press handler, accessibility role and checked state. The same pattern works with React Native’s `Pressable`.

```tsx
import { Pressable, Text } from 'react-native'
import { useSwitch } from 'react-native-headless-ui/switch'

export function FareAlerts() {
  const alerts = useSwitch({ defaultChecked: true })
  return (
    <Pressable {...alerts.buttonProps} accessibilityLabel="Fare alerts" style={{ padding: 14 }}>
      <Text>Fare alerts · {alerts.checked ? 'On' : 'Off'}</Text>
    </Pressable>
  )
}
```

### Style or replace a named part

Use `Parts` to apply styles across a subtree. Inner scopes override individual keys. Each entry in the [catalog](docs/public/components.md) lists its available names. Custom components receive the original native props, including event handlers and refs.

```tsx
import { Parts } from 'react-native-headless-ui/parts'
import { Rating } from 'react-native-headless-ui/rating'

export function TripScore() {
  return (
    <Parts styles={{ 'Rating.item': { padding: 8 }, 'Rating.label': { fontSize: 28 } }}>
      <Rating accessibilityLabel="Comfort" defaultValue={3} />
    </Parts>
  )
}
```

Use [AnimatedParts](https://madreir.github.io/react-native-headless-ui/motion/) with Reanimated styles for the same keys. For controls you render yourself, attach the style directly to your animated view. The `reanimated/motion` and `reanimated/drawer` paths provide transitions, gesture progress and motion hooks.

## Features

The [92 standalone TSX examples](docs/public/components.md) cover 72 public paths. These include 64 component families, two adapters (`segmented-control` and `swipeable`), two hook-only paths, `parts` and three Reanimated integrations. The [mobile previews](example/src/studio) show how to style and combine them.

To own the entire view hierarchy, choose from [20 hooks for native views](docs/public/api.md#custom-native-views). For example, spread the `triggerProps` and `optionProps(item)` from `useSelect` on your own pressables. The demo's ticket browser pairs [useDataTable](docs/public/components.md#usedatatable) with a virtualized `FlatList` of 10,000 rows.

| Area | Public import subpaths |
| --- | --- |
| Inputs | `field`, `form`, `text-area`, `masked-input`, `search-field`, `password-field`, `otp-input`, `pin-pad`, `number-field`, `tags-input`, `editable-text`, `combobox` |
| Choices | `checkbox`, `switch`, `radio-group`, `toggle-group`, `select`, `multi-select`, `rating`, `color-picker`, `slider`, `range-slider`, `wheel-picker` |
| Dates and time | `calendar`, `date-picker`, `date-range-picker`, `time-picker` |
| Overlays and actions | `dialog`, `alert-dialog`, `menu`, `popover`, `tooltip`, `drawer`, `toast`, `bottom-sheet`, `action-sheet`, `command`, `image-viewer` |
| Navigation and disclosure | `tabs`, `segmented-control`, `accordion`, `breadcrumb`, `pagination`, `stepper`, `carousel`, `collapsible-header` |
| Data and status | `data-table`, `infinite-list`, `tree`, `avatar`, `highlight`, `progress`, `skeleton`, `countdown` |
| Gestures | `pressable`, `async-button`, `hold-to-confirm`, `swipeable`, `reorderable-list`, `split-view`, `zoom-view`, `drag-to-snap` |
| Motion | `animated-number`, `press-feedback`, `presence`, `collapse`, `parallax`, `scroll-progress`, `parts`, `reanimated`, `reanimated/drawer`, `reanimated/motion` |

`BottomSheet` supports Gorhom-style snap points, imperative controls, modal presentation, and integrated scrollables. The API reference lists the supported props and methods. [Bottom Sheet API](docs/public/api.md#bottom-sheet)

### Animation and gesture dependencies

| Entries | Additional peer dependencies |
| --- | --- |
| `accordion`, `animated-number`, `collapse`, `reanimated`, `reanimated/motion` | Reanimated 4 and Worklets |
| `action-sheet`, `bottom-sheet`, `drag-to-snap`, `image-viewer`, `range-slider`, `reanimated/drawer`, `reorderable-list`, `slider`, `split-view`, `swipeable`, `zoom-view` | Reanimated 4, Worklets, and Gesture Handler 2 |
| Remaining 56 entries | None |

Reanimated 4 requires the React Native New Architecture. For Expo, use `npx expo install react-native-reanimated react-native-worklets` and add `react-native-gesture-handler` with Expo if you use gestures. For React Native CLI, choose compatible Reanimated and Worklets versions and put `react-native-worklets/plugin` last in your Babel plugins. Wrap the app in `GestureHandlerRootView` for gesture features. [Reanimated setup](https://docs.swmansion.com/react-native-reanimated/docs/fundamentals/getting-started/) · [Compatibility](https://docs.swmansion.com/react-native-reanimated/docs/guides/compatibility/) · [Gesture Handler setup](https://docs.swmansion.com/react-native-gesture-handler/docs/2.x/fundamentals/installation/)

### Liquid Glass tab bar

`react-native-headless-ui-liquid-glass` is a separate package that wraps UIKit's `UITabBarController`. It requires React Native 0.82 or later with the New Architecture. Build with Xcode 26 or later for the system Liquid Glass appearance on iOS 26. Expo apps need a native development build.

Build the optional package with `npm pack --workspace packages/liquid-glass` and install the resulting tarball in your app. [Liquid Glass API and example](packages/liquid-glass/README.md)

## MCP for coding assistants

The [local MCP server](docs/public/mcp.md) searches the catalog in English and Russian, returns copyable examples and type declarations, collects setup instructions, and checks named imports. It runs in a separate Node process and reads a bundled registry. It has no mobile runtime dependencies.

After `npm ci` and `npm run build`, point your MCP client at `node /absolute/path/react-native-headless-ui/packages/mcp/src/server.mjs`. A client launched from the repository root can also use `npm run --silent mcp`. The [setup guide](docs/public/mcp.md) includes JSON and TOML configurations.

## Run the demos

After `npm ci`, use `npm run demo:ios` or `npm run demo:android` to build the Expo app. Search by component, switch themes, open **Code** to copy a starter or **Hook** to see a custom view implementation. Try the trip planner or open the book icon for the original demos, including Liquid Glass on iOS. See [mobile setup and device tests](example/README.md). Use `npm run docs:dev` for the interactive playground. Build the three-language reference and playground together with `npm run docs:pages`.

Before submitting changes, run the TypeScript, unit, Metro bundle, and documentation checks.

```sh
npm run typecheck
npm test
npm run test:bundle
npm run test:consumer
npm run test:minimum
npm run docs:build
```

## License

[MIT](LICENSE)
