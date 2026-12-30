# React Native validation

Local engineering checks for the 0.1.0 workspace, including changes already present on top of `1f30924`. For the setup commands see [Run the mobile demo](../example/README.md) and [Connect a client](../docs/public/mcp.md). These measurements describe the local release builds. No app, package or device data was published.

## Native coverage

The demo uses Expo 58, React 19.3.0, React Native 0.88.1, Reanimated 4.7.1, Worklets 0.13.1 and Gesture Handler 2.33.1. Tests use an installed release build with Hermes and no Metro server. The simulator and emulator runs use portrait orientation.

| Target | Runtime | Maestro passed | Suite time | Preview routes | MCP code links |
| --- | --- | ---: | ---: | ---: | ---: |
| iPhone 17 simulator | iOS 26.5 | 27/27 | 11m 42s | 70/70 | 90/90 |
| iPhone 13 mini simulator | iOS 26.5 | 27/27 | 11m 16s | 70/70 | 90/90 |
| Android arm64 emulator | Android 15 (API 35) | 27/27 | 16m 14s | 70/70 | 90/90 |

These are 27 scenarios repeated on three targets, for 81 successful executions. Timings are Maestro suite durations from JUnit, including UI waits. They do not measure app speed. The iPhones ran in parallel. Each installed iOS bundle was compared with the archive's `main.jsbundle`. The installed Android APK matched the local APK by SHA-256.

[Maestro](../tests/mobile/run.mjs) generates two suites from the public inventory. The first opens 70 previews and checks the screen identifier. The second launches the local MCP server, fetches the 70 starters and 20 custom view recipes over stdio, opens each returned `exampleUrl` and checks the title, example mode and copy action. A route check on its own says nothing about a control's behavior.

[25 interaction flows](../tests/mobile/flows) exercise native inputs, scroll views, modals, gestures and app navigation. The following cases combine multiple changes of state in a single session.

| Scenario | What the test checks |
| --- | --- |
| [Discover a component](../tests/mobile/flows/discovery.yaml) | Switch theme, filter by OTP, enter six digits, reset, copy code, return to the catalog and use both a mixed checkbox and a switch. |
| [Trip planner](../tests/mobile/flows/trip.yaml) | Change the party size, reject a zero-night stay, apply a shorter stay, cancel a new selection, toggle extras, save once. Total goes from $624 to $936, $660, $744 and $636. |
| [Virtualized table](../tests/mobile/flows/virtual.yaml) | Copy the hook example, open 10,000 tickets, select across a sort and jump to both ends of a FlatList. Selection tracks IDs as rows leave and reenter the window. |
| [Suggestions](../tests/mobile/flows/suggestions.yaml) | Check a disabled match and an empty query result, close the keyboard, reopen, choose Tokyo and replace it with Kyoto. |
| [Modal dismissal](../tests/mobile/flows/dismiss.yaml) | Android Back closes the modal before navigating away. On iOS an outside tap closes the modal and the app back button returns to the catalog. |
| [Text editing](../tests/mobile/flows/text.yaml) | Type, delete and replace the last masked digit. Grow the multiline field, clear it, check the return to automatic sizing and type again. |
| [List recovery](../tests/mobile/flows/feed.yaml) | Keep the first four cities while loading fails. Retry, load the remaining pages and scroll within the modal to reveal the final item and count. |
| [Image gestures](../tests/mobile/flows/zoom.yaml) | Double-tap to zoom, pan, use the alternative controls and restore the initial zoom. |

### Device measurements

The interaction files open 66 entries by deep link. The discovery scenario uses the catalog for OTP, Checkbox and Switch. The separate native tests drag the reorderable list. This covers all 70 entries across the interaction suites. An interaction can still exercise only a subset of a component's API.

- [XCUITest](../tests/mobile/Gestures.swift) measures thumb frames and row order after native layout. A simultaneous two-finger pinch on iPhone 17 produced 100% → 240% → 100%. The test checks direction and bounds so small variations in the pinch do not break it.
- The native input test opens Search Field, Masked Input and Search Field again without restarting the app. Before the demo style fix, the placeholder on iPhone 17 grew from 285 to 441 pixels (95 to 147 points) when a native view was reused. The updated demo keeps the initial 285 pixels. The XCTest compares images of the search field within the same run and attaches both images on failure. The Android release bundle was byte-identical across this iOS style change.
- A separate probe swept the drawer horizontally at 12%, 22%, 30%, 52%, 82% and 90% of the screen height. Both iPhone models initially recognized two of six gestures. The surrounding native modal claimed unhandled touches. Letting the panel take those touches after its children raised the result to six of six on each phone. Tests also check vertical movement, selecting an item after reopening, cancelled gestures, RTL placement and opting out of swipe dismissal.
- [ADB](../tests/mobile/android-gestures.mjs) reads Android accessibility bounds and sends swipes and held drags. On both platforms the initial range is $100–$350 on a $500 scale. Dragging past the upper thumb must stop at $300, preserving a $50 gap. Moving the upper thumb then selects $450. The test allows a 2.5% positional tolerance and checks a minimum 44 × 44 logical units per thumb. The list test moves Tokyo from first to third and back.
- [Accessibility audit](../tests/mobile/PreviewAudit.swift) uses XCTest to check contrast, hit regions, descriptions, clipped text and traits in the initial viewport. All 72 routes passed on iPhone 17 in light mode and iPhone 13 mini in dark mode, including the catalog and trip planner. A second pass audited 15 opened surfaces per phone, including a date picker, the virtualized table, a bottom sheet, a toast and the trip calendar. All 174 checks passed without suppressing findings. During development the audit identified undersized range handles and a narrow progress indicator. The visible tracks remain independently styleable.
- [Native control tests](../tests/mobile/ControlStates.swift) checked six controls on both iPhones. XCTest read the accessibility tree before and after each press. The tests compare the three checkbox values, read independent switch values, check the selected radio and disabled fare, reach and release the toggle limit, switch the selected tab and move the expanded state between two questions.
- Additional visual passes used dark mode and 135% text on Android, and dark mode with Accessibility Medium on iPhone 13 mini. The mini showed a clipped counter and, at the largest Dynamic Type size, crowded controls. Digit height now follows font scale and the demo stacks several actions in narrow layouts.
- Screenshot review caught a limitation of the iOS list assertions. The last row existed in the accessibility tree while the dialog clipped it. After adding an explicit swipe within the list, both `feed` and `states/feed` passed again on both iPhones. All six replacement captures were inspected. Both final views show Fukuoka and the count of 12. These four extra runs are separate from the suite timings.

### Reproduce

After creating the release builds as described in the [mobile guide](../example/README.md#test-on-devices), set the three device identifiers and use new output directories. Run each command after the previous one finishes on the same device.

```sh
RUN_DIR="$(mktemp -d)"
npm run test:mobile -- --device "$ANDROID_SERIAL" --screenshots --output "$RUN_DIR/android"
npm run test:mobile -- --device "$IOS_UDID,$SMALL_IOS_UDID" --screenshots --output "$RUN_DIR/ios"
npm run test:android-gestures -- --device "$ANDROID_SERIAL"
npm run test:ios-gestures -- --device "$IOS_UDID"
npm run test:ios-a11y -- --device "$IOS_UDID" --result "$RUN_DIR/audit.xcresult"
npm run test:ios-a11y -- --device "$IOS_UDID" --presented --result "$RUN_DIR/panels.xcresult"
npm run test:ios-a11y -- --device "$IOS_UDID" --controls --result "$RUN_DIR/controls.xcresult"
npm run test:mobile -- --device "$IOS_UDID,$SMALL_IOS_UDID" states --output "$RUN_DIR/states"
```

Maestro stores JUnit results and screenshots under the selected output directory. Set `RUN_DIR` to a writable absolute path. A single iOS identifier runs the same suites once. The sample app's demo data is local and resets between launches.

## Public API and installation

| Check | Result |
| --- | --- |
| `npm run typecheck` | Library, optional Liquid Glass package, example, existing docs and typed tests compile. |
| `npm test` | 72 Node tests and 300 React Native tests in 20 Jest suites. Includes a render and unmount of each of the 90 recipes. |
| `npm run test:consumer` | Install the core and MCP archives in a temporary project. Use the workspace peer versions with RN 0.88.1 and execute the installed MCP binary. |
| `npm run test:minimum` | Repeat with freshly installed React 19.0.0, RN 0.79.0, Gesture Handler 2.28.0, Reanimated 4.0.0 and Worklets 0.4.0. This checks types and package resolution. The simulator and emulator run RN 0.88.1. |
| `npm run docs:build` and `npm run test:web` | The existing documentation playground builds and passes its compatibility check, including reopening a combobox with either arrow key. |

Both [consumer runs](../tests/consumer.mjs) create a fresh RN project and install the core and MCP archives with `--strict-peer-deps`. No packages link back to the checkout. The tests compile the two README quick starts from the archive, [a complete custom form](../examples/PassengerForm.tsx) and 74 recipes across 55 paths without any animation packages. Adding the optional peers under the same strict resolution brings the catalog totals to 90 examples and 70 paths. The checker compares 336 runtime and type exports with the installed declarations.

[Headless contract tests](../tests/headless.test.mjs) inspect the compiled import graph for all public entries, including references in declarations. They check that the MCP dependency list covers each graph and that React and React Native remain the only required packages. A separate check flags literal font and color choices in core style properties. The transparent OTP input sits behind the consumer’s own cells.

[Custom view tests](../tests/native/custom-recipes.test.tsx) exercise all 20 hook examples used by the demo and MCP. They interact with the app's own native views, including selecting a row before sorting, clearing a selection after filtering, changing a rating through an accessibility action, replacing invalid input and loading the next page. TypeScript requires an interaction for every exported hook recipe.

### MCP client compatibility

[The stdio tests](../tests/mcp.test.mjs) exercise the SDK client and four clients using plain JSON-RPC text replies. The latter sessions requested and negotiated `2024-11-05`, `2025-03-26`, `2025-06-18` and `2025-11-25`. Each makes 11 requests including the five tools, lookup of the OTP example in Russian, validation of a valid and invalid import and reading the matching resource. The same calls passed via `npm run --silent mcp`. The SDK test also reads the 71 resources and checks that every recipe matches the built catalog.

The [terminal client](../examples/recipe.mjs) uses the same server from an unrelated working directory. Its tests retrieve a hook by searching in Russian, compare the emitted TSX with the registry, create a file whose name includes a space, refuse an overwrite and verify that an unknown component creates no file. The server itself only reads packaged content.

### Building the examples in separate applications

Run `npm run test:minimum -- --metro` and `npm run test:consumer -- --metro`. Each [temporary project](../tests/consumer-bundle.mjs) installs the matching React Native Metro config and Babel preset. The core run includes 74 recipes, two README examples and the passenger form. Installing the animation peers brings the total from 77 to 93 TSX files. The check verifies every source in the Metro map, excludes the demo and server dependencies, compiles with the app's `hermesc -O` and checks the bytecode header.

| Native peer version | Target | 77 TSX files, bytes | 93 TSX files, bytes |
| --- | --- | ---: | ---: |
| React Native 0.79.0 | iOS | 1,808,847 | 3,209,109 |
| React Native 0.79.0 | Android | 1,815,834 | 3,219,586 |
| React Native 0.88.1 | iOS | 1,547,003 | 2,945,909 |
| React Native 0.88.1 | Android | 1,553,266 | 2,955,052 |

These are complete Hermes bytecode sizes including React Native and peer dependencies. They differ from the minified JavaScript graphs below. The older peer setup was tested through compilation only.

In an additional test with direct JavaScript minification, Metro 0.82.5 reported `Unable to determine short name` in `react-native-worklets/src/initializers.ts` with Worklets 0.4.0. Importing only Worklets reproduced the error. With Worklets 0.4.1 and the other peers unchanged, both minified platform builds passed with all 90 recipes. The normal React Native Hermes path skips Metro minification and optimizes bytecode instead. That path passed with Worklets 0.4.0.

### Rebuilding from source

A clean source copy in a directory with Cyrillic characters and a space had no generated files or native projects. After `npm ci --ignore-scripts` and `npm run build`, the lockfile was unchanged. The mobile snippets, registry and shared search code matched byte for byte. The terminal client saved `useForm` to `Пример формы.tsx` and strict TypeScript accepted the result. Packing the core, MCP and Liquid Glass again produced three archives identical to the ones tested in the consumer projects.

### Compatibility with the original checkout

A separate TypeScript 5.9.3 comparison used declarations built from the starting workspace, including the pending changes there. All 26 original subpaths and 129 named exports remain available. The compiler accepted the updated types of all 59 runtime exports where their previous signatures were expected. It also checked the 70 type-only exports in both directions. All 140 assignments compiled, using sample data for generics such as `CarouselProps<Item>`. These checks cover source compatibility for the tested types. They do not prove identical behavior for all possible props.

In particular, `useDragToSnap` retains the specific translation transform in its return type without referencing internal Reanimated files. The [compile-time assertion](../tests/native/gestures.test.tsx) exercises the style type. The declaration refinement left the 96 compiled JavaScript files, mobile recipes and catalog byte-identical.

The initial app creation uses npm's default peer resolution. In a separate attempt using npm 10.9.7 with `--strict-peer-deps` from the first step, the RN 0.79.0 installation failed to resolve `@react-native/virtualized-lists` before introducing either package. Creating the project with npm's defaults kept the correct RN 0.79.0 version and allowed the subsequent strict installation. RN 0.88.1 also passed the strict installation in one step.

The recipe compiler uses strict TypeScript with `lib: ["ESNext"]` and `skipLibCheck: true`. A second check enables declaration checking for the library files themselves. Applying `skipLibCheck: false` to **all** upstream declarations also reports TS2411 in `AnimatedProps.d.ts`, TS2344 in `VirtualizedList.d.ts` and TS2416 in `ReactNativeDocument.d.ts`. A separate two-line sample importing only `View` and `ViewProps` from React Native 0.88.1 reproduces the same diagnostics under TypeScript 5.9.3.

### Coverage of the compiled library

[21 interaction tests](../tests/native/touch.test.tsx) exercise gesture recognition callbacks, shared values and scrollable sheet content in Jest. They include cancelled drags, coincident thumbs, right-to-left input, a non-divisible minimum gap, reordering when Android resets the translation, and a pinch followed by a pan and a double tap. The tests use Gesture Handler's event helper and Reanimated's JavaScript mock. Actual touch dispatch and native layout are checked separately in the installed app.

The Jest run with V8 coverage measured 4,731 of 4,867 lines (97.20%), 2,342 of 2,794 branches (83.82%) and 670 of 709 functions (94.49%). It covers the 96 compiled JavaScript modules. It excludes Node tests, device runs and the separate Liquid Glass and MCP packages. The Gesture Handler test mock logs an upstream DrawerLayoutAndroid deprecation warning.

```sh
npm run build
npm run test:native -- --coverage --coverageProvider=v8 --coverageDirectory=dist/coverage \
  --coverageReporters=json-summary --coverageReporters=text-summary --collectCoverageFrom='dist/**/*.js'
```

## Metro footprint

[13 production Metro graphs](../tests/verify-metro.mjs) check nine targeted imports and four aggregate builds from the packaged library. Numbers below include the React Native runtime and dependencies. They measure minified JavaScript before Hermes compilation. They do not measure installed app size.

| Entry | Baseline bytes | Current bytes | Library modules |
| --- | ---: | ---: | ---: |
| Checkbox on iOS | 875,056 | 875,832 | 4 |
| ToggleGroupItem on iOS | 875,638 | 876,579 | 4 |
| Select on Android | 882,721 | 884,448 | 5 |
| Combobox on iOS | 877,357 | 878,725 | 4 |
| Carousel on Android | 882,215 | 883,043 | 4 |
| useAnimatedState on iOS | 1,305,122 | 1,305,122 | 1 |

| Public paths | iOS bytes | Android bytes |
| --- | ---: | ---: |
| 55 with only React and React Native | 981,280 | 985,519 |
| All 70, including optional animation and gesture dependencies | 1,584,963 | 1,591,803 |

The original Checkbox graph still consists of `checkbox`, `pressable`, `internal/state` and `internal/animation`. Adding 44 families and the new hook interfaces raised this whole bundle by 776 bytes. The example's icons, drawing and clipboard packages and the MCP server stay outside the core dependencies.

`npm run test:bundle -- --matrix` adds 140 isolated builds. Each imports the primary export of a single catalog entry from the installed archive. All 70 entries matched the modules and optional dependencies listed by MCP on both platforms. The median was four library modules per import, with a range of one to eleven. Of the 70 paths, 55 use no optional dependencies, five add Reanimated and Worklets and ten also use Gesture Handler. The render functions for `Form` and `ColorPicker` leave all native views to the caller. Their isolated bundles use React alone at runtime, so their smaller byte counts do not estimate the cost of a complete screen.

## Additional scale checks

After `npm run build`, run `node --test tests/scale.mjs`. The [five checks](../tests/scale.mjs) cover stable sorting of 100,000 rows, collapse and expansion of a cyclic tree 50,000 levels deep, all seven week starts across a 400-year Gregorian cycle, eight time zones and four local MCP clients. Each client reads the 90 examples and repeats 60 fixed searches in batches of 12, for 600 tool calls in total. The data checks run in Node. The separate device flow renders a virtualized window into 10,000 rows.

## Limits

These runs do not establish frame rates, battery use, physical-device behavior or user adoption. The audit covers the first viewport of each tested state. Full VoiceOver and TalkBack navigation, alternate keyboards and large text in every possible overlay require further device evaluation. The tests exercise the local application and a local MCP client without changing an editor's settings.
