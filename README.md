# React Native Headless UI

Build iOS and Android interfaces with 64 unstyled React Native component families. Bring your own colors, typography, icons and spacing. The library handles state, gestures and accessibility and exposes a typed import path for each feature. No global theme provider is required.

[npm](https://www.npmjs.com/package/@madreir/react-native-headless-ui) · [Documentation](https://madreir.github.io/react-native-headless-ui/) · [Руководство](https://madreir.github.io/react-native-headless-ui/ru/) · [Deutsch](https://madreir.github.io/react-native-headless-ui/de/) · [Component index](https://madreir.github.io/react-native-headless-ui/components/) · [Playground](https://madreir.github.io/react-native-headless-ui/playground/#examples) · [MCP](https://madreir.github.io/react-native-headless-ui/mcp/) · [llms.txt](https://madreir.github.io/react-native-headless-ui/llms.txt)

<p>
  <img src="https://raw.githubusercontent.com/madreir/react-native-headless-ui/v2.0.0/example/screenshots/catalog.png" width="30%" alt="Mobile component catalog">
  <img src="https://raw.githubusercontent.com/madreir/react-native-headless-ui/v2.0.0/example/screenshots/trip.png" width="30%" alt="Trip planner composed from headless controls">
  <img src="https://raw.githubusercontent.com/madreir/react-native-headless-ui/v2.0.0/example/screenshots/dates.png" width="30%" alt="A date range picker styled by the demo app">
</p>

## Installation

In an app with React 19 and React Native 0.79 or later, run

```sh
npm install @madreir/react-native-headless-ui
```

Import each feature from its own subpath. If your app uses v1, follow the [migration guide](https://madreir.github.io/react-native-headless-ui/migration/) to move to the `@madreir` scope.

## Quick start

`Checkbox` supplies the accessibility role and checked state. Its style and render functions receive the current state, so the same component can use different visuals in different parts of your app. For controlled state, pass `checked` and `onCheckedChange`.

```tsx
import { Text } from 'react-native'
import { Checkbox } from '@madreir/react-native-headless-ui/checkbox'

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

Add `animation={useAnimatedState(...)}` to animate the same Checkbox with Reanimated. Use the shared state to interpolate colors, opacity, or transforms and keep the render function for the label. [Animated Checkbox and component support](https://github.com/madreir/react-native-headless-ui/blob/v2.0.0/docs/public/api.md#reanimated)

### Use your own native controls

If you already have a button in your design system, spread `buttonProps` on it. The hook supplies the press handler, accessibility role and checked state. The same pattern works with React Native’s `Pressable`.

```tsx
import { Pressable, Text } from 'react-native'
import { useSwitch } from '@madreir/react-native-headless-ui/switch'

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

Use `Parts` to apply styles across a subtree. Inner scopes override individual keys. Each entry in the [catalog](https://madreir.github.io/react-native-headless-ui/components/) lists its available names. Custom components receive the original native props, including event handlers and refs.

```tsx
import { Parts } from '@madreir/react-native-headless-ui/parts'
import { Rating } from '@madreir/react-native-headless-ui/rating'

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

The [92 standalone TSX examples](https://madreir.github.io/react-native-headless-ui/components/) cover 72 public paths. These include 64 component families, two adapters (`segmented-control` and `swipeable`), two hook-only paths, `parts` and three Reanimated integrations. The [mobile previews](https://github.com/madreir/react-native-headless-ui/tree/v2.0.0/example/src/studio) show how to style and combine them.

To own the entire view hierarchy, choose from [20 hooks for native views](https://github.com/madreir/react-native-headless-ui/blob/v2.0.0/docs/public/api.md#custom-native-views). For example, spread the `triggerProps` and `optionProps(item)` from `useSelect` on your own pressables. The demo's ticket browser pairs [useDataTable](https://madreir.github.io/react-native-headless-ui/components/data-table/) with a virtualized `FlatList` of 10,000 rows.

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

`BottomSheet` supports Gorhom-style snap points, imperative controls, modal presentation, and integrated scrollables. The API reference lists the supported props and methods. [Bottom Sheet API](https://github.com/madreir/react-native-headless-ui/blob/v2.0.0/docs/public/api.md#bottom-sheet)

### Animation and gesture dependencies

| Entries | Additional peer dependencies |
| --- | --- |
| `accordion`, `animated-number`, `collapse`, `reanimated`, `reanimated/motion` | Reanimated 4 and Worklets |
| `action-sheet`, `bottom-sheet`, `drag-to-snap`, `image-viewer`, `range-slider`, `reanimated/drawer`, `reorderable-list`, `slider`, `split-view`, `swipeable`, `zoom-view` | Reanimated 4, Worklets, and Gesture Handler 2 |
| Remaining 56 entries | None |

Reanimated 4 requires the React Native New Architecture. For Expo, use `npx expo install react-native-reanimated react-native-worklets` and add `react-native-gesture-handler` with Expo if you use gestures. For React Native CLI, choose compatible Reanimated and Worklets versions and put `react-native-worklets/plugin` last in your Babel plugins. Wrap the app in `GestureHandlerRootView` for gesture features. [Reanimated setup](https://docs.swmansion.com/react-native-reanimated/docs/fundamentals/getting-started/) · [Compatibility](https://docs.swmansion.com/react-native-reanimated/docs/guides/compatibility/) · [Gesture Handler setup](https://docs.swmansion.com/react-native-gesture-handler/docs/2.x/fundamentals/installation/)

### Liquid Glass tab bar

The optional [Liquid Glass package](https://www.npmjs.com/package/@madreir/react-native-headless-ui-liquid-glass) wraps UIKit’s `UITabBarController`. It requires React Native 0.82 or later with the New Architecture. Build with Xcode 26 or later for the system Liquid Glass appearance on iOS 26. Expo apps need a native development build.

```sh
npm install @madreir/react-native-headless-ui-liquid-glass
```

Rebuild your native app. See the [tab bar example](https://github.com/madreir/react-native-headless-ui/tree/v2.0.0/packages/liquid-glass) for tab icons, badges and controlled selection.

## MCP for coding assistants

The [MCP server](https://www.npmjs.com/package/@madreir/react-native-headless-ui-mcp) searches the catalog in English and Russian, returns TSX examples and type declarations, and checks named imports. It runs locally on Node.js 22.13+ and reads a bundled catalog. It needs no access to your app directory.

Set your editor’s MCP command to `npx` and its arguments to `["-y", "@madreir/react-native-headless-ui-mcp@2.0.0"]`. See the [MCP guide](https://madreir.github.io/react-native-headless-ui/mcp/) for a complete configuration.

## Demos

Try the [interactive playground](https://madreir.github.io/react-native-headless-ui/playground/#examples) or run the [Expo demo](https://github.com/madreir/react-native-headless-ui/tree/v2.0.0/example) on iOS or Android. Open **Code** to copy a starter or **Hook** to see a custom view implementation. To run the project checks, see [Contributing](https://github.com/madreir/react-native-headless-ui/blob/main/CONTRIBUTING.md).

## License

[MIT](https://github.com/madreir/react-native-headless-ui/blob/v2.0.0/LICENSE)
