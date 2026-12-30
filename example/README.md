# Headless UI Demo

The Expo app has 72 interactive examples for iOS and Android. Search by component, task or Russian keyword. Each screen opens in **Preview**. Use **Code** to copy a self-contained TSX starter or the reset button to restore the initial state. The moon switches between light and dark themes. The book opens the original demos, including the native Liquid Glass tab bar on iOS.

**Trip planner** combines a date range, a dialog, numeric input, choices, toggles, an updated total and a save confirmation. All data is local to the example. Leaving the planner discards the draft.

**Hook** shows how to connect your own native views on 20 screens. Try the [custom view recipes](../docs/public/api.md#custom-native-views) or tap **Browse 10,000 tickets** in Data Table. Select a row, sort the list, then jump to the end and back. The demo uses a React Native `FlatList` with `useDataTable` to keep row selection independent of the visible window.

For a complete screen using your own controls, copy [PassengerForm.tsx](../examples/PassengerForm.tsx) and pass a `save` callback. It combines `useForm`, `useField` and `useCheckbox`. Return a field error such as `{ name: 'Already on this booking' }` to let the passenger edit the draft. The callback also receives an `AbortSignal` for requests that outlive the form.

For the same snippets in a terminal, run `node examples/recipe.mjs useDataTable` from the repository root after building. [The example MCP client](../docs/public/mcp.md#try-it-in-a-terminal) can search in English or Russian and save a new TSX file.

## iOS · Browse and compose

<p>
  <img src="screenshots/catalog.png" width="30%" alt="Component search and categories">
  <img src="screenshots/trip.png" width="30%" alt="Trip planner">
  <img src="screenshots/dates.png" width="30%" alt="Date range preview">
</p>

## Android · Style and reuse

<p>
  <img src="screenshots/color-picker.png" width="30%" alt="Dark palette with four accessible channel controls">
  <img src="screenshots/table.png" width="30%" alt="Selectable train fares and a link to the virtualized list">
  <img src="screenshots/hook.png" width="30%" alt="Copyable useCheckbox example with a native Pressable">
</p>

The previews are styled by the app. In the **Hook** tab, scroll horizontally to inspect longer lines or use **Copy** to take the whole example. See the [validation report](../reports/mobile-validation.md) for device coverage and limits.

## iPhone 13 mini · After a tap

<p>
  <img src="screenshots/drawer.png" width="30%" alt="Drawer open with Kyoto selected">
  <img src="screenshots/collapse.png" width="30%" alt="Expanded itinerary with a lake illustration">
  <img src="screenshots/data-table.png" width="30%" alt="Ten thousand tickets sorted by descending ID with two rows selected">
</p>

Open Drawer, Collapse or Data Table from the catalog to try these states. Swipe across the illustration to close the drawer. In the table, selecting a row leaves it selected when it scrolls off screen.

## Run from the repository root

Use Node 22.13 or a later 22.x release. Install Xcode and CocoaPods for iOS or the Android SDK and a compatible JDK for Android. Start a simulator or emulator and run the matching command.

```sh
npm install
npm run demo:ios
# or
npm run demo:android
```

The first build generates the native project in `example/`. The app uses native modules and needs a native build. Use `npm run demo:start` to restart Metro. When you change the library, run `npm run build` to refresh `dist/`, the code snippets and the MCP registry. Changes inside `example/src/studio/` are handled by Metro.

Generated Android projects use [an Expo config plugin](plugins/with-workspace-inputs.cjs) to invalidate the release JS bundle when a workspace package, the catalog or a recipe changes. If you already generated `example/android` before this plugin was added, preserve any local native edits and regenerate the Expo Android project to apply it.

## Open a screen directly

For an installed standalone build, use the device identifier reported by `xcrun simctl list devices` or `adb devices`.

```sh
xcrun simctl openurl "$IOS_UDID" headless-ui-demo://component/date-range-picker
adb -s "$ANDROID_SERIAL" shell am start -a android.intent.action.VIEW -d headless-ui-demo://component/slider dev.headlessui.demo
```

Append any public [subpath](../examples/catalog.json) to `headless-ui-demo://component/` for its preview or `headless-ui-demo://code/` for the starter. For a hook example, use `headless-ui-demo://hook/data-table` or another path from the [hook guide](../docs/public/api.md#custom-native-views). Other routes include `headless-ui-demo://trip`, `headless-ui-demo://catalog` and `headless-ui-demo://classic`.

## Test on devices

Use an installed release build and the [Maestro CLI](https://docs.maestro.dev/). A standalone build avoids dev server and developer menu prompts. For Expo builds, select the release configuration with `npm run demo:ios -- --configuration Release` or `npm run demo:android -- --variant release`.

```sh
npm run test:mobile -- --device "$IOS_UDID" catalog --screenshots
npm run test:mobile -- --device "$IOS_UDID" examples
npm run test:mobile -- --device "$IOS_UDID" states
npm run test:mobile -- --device "$IOS_UDID" states/feed
npm run test:mobile -- --device "$ANDROID_SERIAL" trip dates wheels
npm run test:mobile -- --device "$IOS_UDID,$SECOND_IOS_UDID" flows
npm run test:mobile -- --device "$ANDROID_SERIAL" --output /tmp/headless-tests
npm run test:android-gestures -- --device "$ANDROID_SERIAL"
npm run test:android-a11y -- --device "$ANDROID_SERIAL"
npm run test:ios-gestures -- --device "$IOS_UDID"
npm run test:ios-a11y -- --device "$IOS_UDID" catalog trip range-slider
npm run test:ios-a11y -- --device "$IOS_UDID" --presented
npm run test:ios-a11y -- --device "$IOS_UDID" --controls
```

With no suite name, the runner opens every preview, checks the examples and runs the interaction flows. `catalog` builds the route checks from the registry. `examples` starts the local MCP server, requests all 92 snippets and checks each code link on the device. Run `npm run build` first to refresh the registry. `flows` runs all [interaction scenarios](../tests/mobile/flows). Use an individual YAML basename to reproduce a failure.

The runner prints the result directory and writes JUnit XML and failure artifacts there. With `--screenshots` the catalog run also verifies a fresh set of 72 PNGs per device. Specify multiple devices with `--device "$IOS_UDID,$SMALL_IOS_UDID"`. Each parallel run gets a unique filename prefix so devices can share the same output directory.

Use `states` to capture 34 interactions on each device, including open dialogs, field validation and recovery from a failed request. The runner reads `# capture` comments from the same 11 flows and inserts screenshot commands into temporary copies. It checks every capture against the files present before the run. The regular interaction tests ignore these comments. To collect both previews and interactions in one run, use `catalog states --screenshots`.

Use `states/feed` to capture just the first page, error and retry result. Pass several flow names such as `states/overlays states/trip` to inspect a smaller set after changing a screen. Each selected YAML file must have a capture point.

Run the gesture tests separately once Maestro finishes. Both tests measure the initial slider positions, drag the thumbs against the minimum gap, move a list row down and back up, and swipe the drawer at six heights. The Android test uses ADB on an unlocked portrait device. The [iOS test](../tests/mobile/Gestures.swift) also pinches with two fingers and compares the search field before and after a visit to Masked Input in the same process. It uses Xcode, a simulator running iOS 17 or newer and Ruby with the `xcodeproj` gem. The script creates a temporary UI test target and uses the installed demo without modifying the Expo project.

The [iOS accessibility audit](../tests/mobile/PreviewAudit.swift) checks contrast, hit regions, descriptions, clipped text and traits. Omit the screen names to audit the initial view of all 72 entries, the catalog and the trip planner. Use `--presented` for 15 additional states. This mode opens the panel or message and waits for its content before running the audit. To check a subset, pass names such as `--presented dialog tooltip bottom-sheet`. Test reading order, announcements and keyboard states separately with a screen reader. Both iOS commands accept `--result /path/to/new.xcresult` to keep screenshots and diagnostics.

The [control tests](../tests/mobile/ControlStates.swift) use `--controls` to inspect native accessibility values before and after each press. They check a partially selected group, independent switches, a disabled radio option, the selection limit on a toggle group, tab selection and accordion expansion.

The [Android control tests](../tests/mobile/android-controls.mjs) read Android's accessibility hierarchy with UI Automator on the same six screens and on Async Button. They check the native checked, enabled and selected flags and the actual descriptions after a mixed selection, failed download, reset and successful retry. These tests require an unlocked Android device with the standalone app installed.

## Files

- [Studio](src/studio/) contains the mobile presentation, original vector artwork, controls and preview screens. Its colors, layout, icon set and clipboard integration belong to the example app.
- [Recipes](../examples/recipes.tsx) supply the snippets displayed on the Code tab and returned by MCP. They are typechecked separately from the styled demos.
- [ClassicExamples](src/ClassicExamples.tsx) uses [shared examples](../examples/showcase.tsx), [extra motion demos](src/ExtraDemos.tsx) and [Liquid Glass](src/GlassDemo.tsx).
