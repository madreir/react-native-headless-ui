# React Native Headless UI

## Setup

Use React 19 and React Native 0.79 or newer. Import public features by subpath, such as `react-native-headless-ui/checkbox`. Each subpath resolves directly to an ESM module. Only install animation and gesture peer dependencies if your chosen components require them.

`Slider`, `BottomSheet`, `ActionSheet`, `Swipeable`, and `useDragToSnap` use React Native Gesture Handler. Wrap the app in `GestureHandlerRootView`. They use Reanimated and Worklets for gesture-linked motion. `Accordion`, `Collapse`, and `AnimatedNumber` also need Reanimated and Worklets.

Choose compatible Reanimated and Worklets versions for your React Native version. For a React Native CLI app, add `react-native-worklets/plugin` last in the Babel plugins list. Expo selects compatible versions via `npx expo install`. The documentation playground uses React Native Web.

## Public entry points

| Package subpath | Exports and behavior |
| --- | --- |
| `pressable` | `Pressable`. Style or render with `pressed`, `focused`, `hovered`, and `disabled`. |
| `field` | `Field`. Connects label, description, and error with a `TextInput`. Override with `renderInput`. |
| `checkbox` | `Checkbox`. Accepts `checked`, `defaultChecked`, and `onCheckedChange`. State can be `true`, `false`, or `mixed`. |
| `switch` | `Switch`. Accepts `checked`, `defaultChecked`, and `onCheckedChange`. Supply `trackStyle` and `thumbStyle`. |
| `radio-group` | `RadioGroup`, `Radio`. Select a string `value`. Use `defaultValue` or pair `value` with `onValueChange`. |
| `toggle-group` | `ToggleGroup`, `ToggleGroupItem`. Select one item by default or several with `multiple`. |
| `select` | `Select`. Choose a single value from a scrollable modal list with disabled options. |
| `combobox` | `Combobox`. Filter suggestions in a text field and choose a single value. |
| `slider` | `Slider`. `min`, `max`, `step`, and `value`. The thumb and fill track the gesture. `onValueChange` commits on gesture completion or accessibility adjustment. |
| `tabs` | `Tabs`, `TabList`, `Tab`, `TabPanel`, and `TabIndicator`. `TabPanel` can opt into `keepMounted`. Place the indicator directly in the list. |
| `segmented-control` | `SegmentedControl`, `SegmentList`, `Segment`, and `SegmentIndicator`. Use the same selection props as `Tabs`. |
| `accordion` | `Accordion`, `AccordionItem`, `AccordionTrigger`, `AccordionContent`. The value is an array of item IDs. `multiple` enables concurrent panels. |
| `dialog` | `Dialog`, `DialogBackdrop`, `DialogContent`, and `DialogClose`. Control it with `open` and `onOpenChange`. |
| `bottom-sheet` | `BottomSheet` (named and default export), `BottomSheetModal`, `BottomSheetModalProvider`, `BottomSheetBackdrop`, `BottomSheetView`, `BottomSheetScrollView`, `BottomSheetFlatList`, `BottomSheetSectionList`, `BottomSheetTextInput`, `useBottomSheet`, and `useBottomSheetModal`. |
| `action-sheet` | `ActionSheet`. Control with `open` and provide `actions` with `id`, `label`, `onSelect`, and optional `destructive`, `disabled`, or `closeOnSelect`. Handle rejected promises with `onActionError`. |
| `carousel` | `Carousel`. Use `data`, `renderItem`, `itemWidth`, `gap`, `loop`, `autoPlayInterval`, `onIndexChange`, and `renderPagination`. The ref provides `scrollToIndex`, `next`, and `previous`. Pagination progress is measured in slides. |
| `swipeable` | `Swipeable`, `SwipeableMethods`, `SwipeableProps` from Gesture Handler’s Reanimated swipe primitive. Supply `renderLeftActions` or `renderRightActions`. |
| `animated-number` | `AnimatedNumber`. Provide `value`, `mode` (`roll` or `count`), `locale`, `formatOptions`, `duration`, `lineHeight`, and `textStyle`. Live status announcements are opt-in. |
| `press-feedback` | `PressFeedback`. A `Pressable` with an animated `pressedScale`. |
| `presence` | `Presence`. Mount or unmount with `visible`, `fromOpacity`, `fromTranslateY`, `fromScale`, and `duration`. |
| `collapse` | `Collapse`. Animate to content height with `open`, `contentStyle`, and `duration`. |
| `drag-to-snap` | `useDragToSnap`. Pass `points`, an `axis`, and `onSnap`. Connect its `gesture` to `GestureDetector` and spread `animatedStyle` on an animated view. |
| `scroll-progress` | `useScrollProgress`. Spread `scrollProps` on an `Animated.ScrollView`. `progress` is normalized from 0 to 1. |
| `parallax` | `Parallax`. Pass a `progress` from 0 to 1, a `distance`, and optional `horizontal`. |

## Toggle Group

Set a distinct string `value` on each `ToggleGroupItem`. Use `defaultValue` for an initial selection or pair `value` with `onValueChange` for controlled state. Both modes use an array of strings. In single-selection mode the group uses the first value. Press a selected item again to clear it. Set `disabled` on a group or individual item to prevent interaction.

Item styles and render functions receive `selected`, `pressed`, `focused`, `hovered`, and `disabled`. Give the group and each item an accessible name. On the web, Tab moves between buttons and Enter or Space toggles the focused item. [Interactive example](./#toggle-group)

## Select

Pass an `accessibilityLabel` and an array of `options` with unique string `value`s, `label`s, and an optional `disabled` flag. Use `defaultValue` for an initial selection or pair `value` with `onValueChange` for controlled selection. Use `null` to show the `placeholder`. The trigger is disabled when all options are unavailable.

Use `triggerStyle`, `optionStyle`, `contentStyle`, `backdropStyle`, `cancelStyle`, and `textStyle` to style the control. `renderValue` receives the selected `option` and the `open` state. `renderOption` receives the option and its state, including `selected` and the web keyboard highlight `active`. Give `active` a visible style. Set `cancelLabel` to localize dismissal.

On the web, use arrows, Home, End, or type an option name to move the highlight. Enter or Space selects the highlighted option. Escape and Cancel dismiss the list. [Interactive example](./#select) · [WAI-ARIA listbox pattern](https://www.w3.org/WAI/ARIA/apg/patterns/listbox/)

## Combobox

Pass `accessibilityLabel` and `options` with unique string `value`s, `label`s, and optional `disabled` flags. Set `defaultValue` for an initial selection or pair `value` with `onValueChange` for a controlled selection. A `null` value shows the `placeholder` when the input is empty.

The inline list opens when the field receives focus. Typing filters labels by case-insensitive substring. Pass `filterOption(option, query)` for custom matching. An empty query shows all options. Selecting an enabled option commits its `value` and displays its label. Leaving the field or pressing Escape on the web restores the committed label. Set `noResultsText` to localize an empty result.

Style the root with `style`, the field with `inputStyle` and `placeholderTextColor`, and the scrollable list with `listStyle`. Use `optionStyle`, `textStyle`, and `renderOption` for the rows. Row style and render callbacks receive `selected`, `active`, `pressed`, `focused`, `hovered`, and `disabled`. Give `active` a visible style for web keyboard navigation.

On the web, Arrow Down and Arrow Up highlight enabled options and Enter commits the highlight. Tab moves to the next control. On mobile, tap an option to select it and dismiss the keyboard. For a Combobox inside another `ScrollView`, set `keyboardShouldPersistTaps="handled"` on the ancestor so the first tap can select an option. [Interactive example](./#combobox) · [WAI-ARIA combobox pattern](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/)

## Bottom Sheet

Snap points are visible heights expressed in pixels or percentages. Index `-1` closes the sheet. The sheet overlays its nearest positioned parent. Dynamic sizing adds a measured snap point based on `BottomSheetView` or a `BottomSheet` scrollable. Set `enableDynamicSizing={false}` to keep snap point indices fixed.

```tsx
import BottomSheet, { BottomSheetScrollView } from 'react-native-headless-ui/bottom-sheet'

<BottomSheet
  ref={sheet}
  snapPoints={[180, '75%']}
  index={-1}
  enableDynamicSizing={false}
  enablePanDownToClose
>
  <BottomSheetScrollView>{content}</BottomSheetScrollView>
</BottomSheet>

sheet.current?.snapToIndex(1)
```

The ref supports `snapToIndex`, `snapToPosition`, `expand`, `collapse`, `close`, and `forceClose`. Control transitions with `onChange`, `onAnimate`, and `onClose`. Customize presentation with `backgroundStyle`, `handleStyle`, `handleIndicatorStyle`, `handleComponent`, `backdropComponent`, `topInset`, and `bottomInset`. A `BottomSheetModal` ref also supports `present(data?)` and `dismiss()`.

This implementation covers the documented subset of Gorhom-style props and methods. For modal lookup, provide a `name` to `BottomSheetModal` and mount it inside `BottomSheetModalProvider`. Use one active scrollable per sheet. `BottomSheetTextInput` is the standard RN text input. Installed native scroll and gesture behavior is platform-dependent.

## Liquid Glass Tab Bar

Install the separate `react-native-headless-ui-liquid-glass` package. It requires the React Native New Architecture on iOS. Build with Xcode 26 or later for Liquid Glass on iOS 26. The package gives older iOS versions the system tab bar available on those versions.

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

Pass one child per tab with up to five tabs. `selectedIndex` and `onIndexChange` provide controlled selection. `onTabPress` also reports reselecting the current tab.

## Planned

The [upcoming list](./#upcoming) shows planned components and effects with a `Soon` status. Their public import paths are pending.

`SecureView` is a planned native container for sensitive content. The iOS design uses a secure UIKit container for its children. The Android design uses `FLAG_SECURE` on the containing window while the view is mounted. [Android window flags](https://developer.android.com/reference/android/view/WindowManager.LayoutParams#FLAG_SECURE)
