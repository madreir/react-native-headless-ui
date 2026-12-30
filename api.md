# React Native Headless UI

## Setup

```sh
npm install @madreir/react-native-headless-ui
```

Use React 19 and React Native 0.79 or newer. Import public features by subpath, such as `@madreir/react-native-headless-ui/checkbox`. Each subpath resolves directly to an ESM module. Only install animation and gesture peer dependencies if your chosen components require them.

`Slider`, `RangeSlider`, `BottomSheet`, `ActionSheet`, `Swipeable`, `ReorderableList`, `SplitView`, `ZoomView`, `ImageViewer`, `ReanimatedDrawer` and `useDragToSnap` use React Native Gesture Handler. Wrap the app in `GestureHandlerRootView`, including the content of any native modals that host your gestures. They use Reanimated and Worklets for gesture-linked motion. `Accordion`, `Collapse`, `AnimatedNumber`, `reanimated` and `reanimated/motion` also need Reanimated and Worklets. The remaining paths need only React and React Native.

Choose compatible Reanimated and Worklets versions for your React Native version. For a React Native CLI app, add `react-native-worklets/plugin` last in the Babel plugins list. Expo selects compatible versions via `npx expo install`. The documentation playground uses React Native Web.

On React Native 0.79.0 with Reanimated 4.0.0, use Worklets 0.4.1 if you minify JavaScript directly with Metro. Our test of Metro 0.82.5 and Worklets 0.4.0 produced an `Unable to determine short name` error inside Worklets alone. The standard Hermes release build runs its own optimizer.

## Public entry points

The [component catalog](components.md) contains a typed example, usage notes and additional peer dependencies for each of the 72 subpaths. The [MCP server](mcp.md) can return their declarations and validate imports.

| What you need | Start here |
| --- | --- |
| Forms and longer input | [Form](components.md#form), [TextArea](components.md#textarea), [MaskedInput](components.md#maskedinput), [AsyncButton](components.md#asyncbutton) |
| Input, validation and editing | [Field](components.md#field), [SearchField](components.md#searchfield), [PasswordField](components.md#passwordfield), [NumberField](components.md#numberfield), [EditableText](components.md#editabletext), [TagsInput](components.md#tagsinput) |
| Verification codes and custom PIN entry | [OtpInput](components.md#otpinput) for the system keyboard and autofill, [PinPad](components.md#pinpad) for custom keys |
| Single and multiple choices | [RadioGroup](components.md#radiogroup), [Select](#select), [Combobox](#combobox), [ToggleGroup](#toggle-group), [MultiSelect](components.md#multiselect), [WheelPicker](components.md#wheelpicker) |
| A color, number or interval | [ColorPicker](components.md#colorpicker), [Rating](components.md#rating), [Slider](components.md#slider), [RangeSlider](components.md#rangeslider) |
| Dates and times | [Calendar](components.md#calendar), [DatePicker](components.md#datepicker), [DateRangePicker](components.md#daterangepicker), [TimePicker](components.md#timepicker) |
| Prompts and contextual actions | [AlertDialog](components.md#alertdialog), [Popover](components.md#popover), [Menu](components.md#menu), [Tooltip](components.md#tooltip), [Command](components.md#command), [Toast](components.md#toast), [Drawer](components.md#drawer) |
| Moving through content | [Breadcrumb](components.md#breadcrumb), [Pagination](components.md#pagination), [Stepper](components.md#stepper), [CollapsibleHeader](components.md#collapsibleheader) |
| Data and status | [InfiniteList](components.md#infinitelist), [DataTable](components.md#datatable), [Tree](components.md#tree), [Avatar](components.md#avatar), [Highlight](components.md#highlight), [Progress](components.md#progress), [Skeleton](components.md#skeleton), [Countdown](components.md#countdown) |
| Touch interactions | [HoldToConfirm](components.md#holdtoconfirm), [SplitView](components.md#splitview), [ZoomView](components.md#zoomview), [ImageViewer](components.md#imageviewer), [ReorderableList](components.md#reorderablelist) |

### State and presentation

Use `defaultValue` for an initial local value. Pass `value` and `onValueChange` when your screen owns the selection. Checkable controls use `checked` and `onCheckedChange`. Overlays use `open` and `onOpenChange`. A defined controlled prop remains the source of truth even if the parent declines an update. Use `null` to clear nullable controls.

Pass functions to state-dependent style and render props. Supply native `Text` for strings in custom slots. Forward provided label, action and accessibility props when replacing built-in parts. Localize labels and provide visible pressed, selected and disabled states. The app supplies insets, fonts and touch target sizes. [The mobile examples](components.md) show minimal implementations.

Dates use Gregorian calendar strings (`YYYY-MM-DD`) and months use `YYYY-MM`. Ranges count both endpoints. For a hotel stay, two days equal one night. The calendar avoids conversions through local midnight. Time values use `HH:mm` on a 24-hour clock even with `hour12`. Combine a date with a time zone in the app if you need an instant.

For `NumberField` and `TagsInput`, `disabled` locks the whole control. Pass `inputProps={{ readOnly: true }}` to lock only keyboard entry and keep the step buttons or tag removal actions available. Number drafts commit on submit or blur. `Slider` and `RangeSlider` include the upper bound as a stop even if the last interval is shorter than `step`.

For a checkbox that can be partially selected, set a localized `accessibilityLabel` on `Checkbox` or on your own pressable alongside `useCheckbox().buttonProps`. Android uses this name when announcing the mixed state. For example, use the group name “All files” and let the native checked state describe how many choices are selected. Keep the label independent of the current selection.

### Core, sheet and motion contracts

| Package subpath | Exports and behavior |
| --- | --- |
| `pressable` | `Pressable`. Style or render with `pressed`, `focused`, `hovered`, and `disabled`. |
| `field` | `Field`. Connects label, description, and error with a `TextInput`. Override `renderInput`, `renderLabel` and `renderError` and forward the provided props. |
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
| `dialog` | `Dialog`, `DialogBackdrop`, `DialogContent` and `DialogClose`. Pass a `trigger` or control `open` with `onOpenChange`. With `dismissible={false}` provide an explicit close action. |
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
| `reanimated` | `useAnimatedState` and `useAnimatedStyle` for optional Reanimated styles and shared component state. |
| `parts` | `Parts` overrides styles and native components by name. `usePressableState` returns the nearest scoped pressable state. |
| `reanimated/drawer` | `ReanimatedDrawer` accepts the Drawer API and exposes gesture and transition progress. |
| `reanimated/motion` | Reanimated scroll and carousel progress, presence, parallax, tab indicators, press feedback, hold progress, skeletons and collapsible headers. |

## Custom native views

These hooks share their logic with the matching components. They render no views. The linked examples use React Native directly. Spread the returned props on the host control so the accessibility state stays in sync. If your app also needs a handler, call the returned handler from yours.

| Hook | What to connect |
| --- | --- |
| [useField](components.md#usefield) | Spread `labelProps`, `descriptionProps` and `errorProps` on native text. Bind `inputProps` to a text input and read `focused` and `invalid`. |
| [useForm](components.md#useform) | Spread `text(field)` on a `TextInput` or call `setValue` from your own picker. Read `errors` and `pending` and bind `submit` to your action. |
| [useCheckbox](components.md#usecheckbox) | Bind `buttonProps` to a pressable. Distinguish `true`, `false` and `'mixed'` when rendering the mark. |
| [useSwitch](components.md#useswitch) | Bind `buttonProps` to a pressable. Render the track, thumb or label from `checked`. |
| [useRadioGroup](components.md#useradiogroup) | Bind `groupProps` to a container and `itemProps(id, disabled)` to each choice. Compare `value` with the item ID. |
| [useToggleGroup](components.md#usetogglegroup) | Render a list of `itemProps(id, disabled)` buttons. Style each from `value.includes(id)` and `button.disabled`. |
| [useRating](components.md#userating) | Apply `rootProps` to one adjustable view and `itemProps(score)` to the individual touch targets. Scores start at one. |
| [useSelect](components.md#useselect) | Connect `triggerProps` and `optionProps(option)` to pressables. Use `open` and `close` to present and dismiss your own sheet. |
| [useMultiSelect](components.md#usemultiselect) | Bind `inputProps` and display `rows`. `value` contains IDs and `selected` contains matching options, including those outside the current filter. |
| [useCombobox](components.md#usecombobox) | Bind `inputProps`, `rows` and `optionProps(option)`. Set `keyboardShouldPersistTaps="handled"` on the list. `busy` hides stale suggestions. |
| [useCalendar](components.md#usecalendar) | Use `header` for navigation, `weekdays` for labels and `weeks` for dates. Keep a blank space for null cells. Bind `dayProps(day)` to visible dates. |
| [useDialog](components.md#usedialog) | Connect `triggerProps`, native `modalProps` and `contentProps`. Call `dismiss` for backdrop presses or `close` to explicitly close a non-dismissible dialog. |
| [useTabs](components.md#usetabs) | Connect `listProps`, `tabProps(id)` and `panelProps(id)`. Preserve the returned panel style to hide inactive content or conditionally render only the active panel. |
| [useAccordion](components.md#useaccordion) | Bind `triggerProps(id, disabled)` and use `isOpen(id)` to mount or animate each section. |
| [usePagination](components.md#usepagination) | Use `previousProps` and `nextProps` for a compact pager. To show numbered buttons, map `tokens` to `pageProps(n)` or an ellipsis. |
| [useStepper](components.md#usestepper) | Call `next`, `previous` or `goTo`, or spread `stepProps(step)` on each step. Handle `null` when no step is enabled. |
| [useColorPicker](components.md#usecolorpicker) | Connect `swatch(hex, label)` to buttons and `channel(name)` to adjustable inputs. Read the resulting hex `value`. |
| [useDataTable](components.md#usedatatable) | Render `rows` with `FlatList` and `extraData={table.selection}`. Apply `headerProps(column)` and `rowProps(row)`. Use stable keys. |
| [useTree](components.md#usetree) | Render the visible `rows`. Use `row.depth` for indentation, `row.item.data` for typed metadata and `rowProps(row)` for selection and expansion. |
| [useInfiniteList](components.md#useinfinitelist) | Pass `items`, `loadMore` and `refresh` to a list. Expose a retry action when `status` is `error`. |

## Forms and async actions

Start with [useForm](components.md#useform) when the screen already has inputs. [Form](components.md#form) exposes the same state through a render function. Both require `defaultValues` and `onSubmit`.

1. Define a flat draft such as `{ name: '', windowSeat: false }`. Use `form.text('name')` on a `TextInput` or pass it to `useField` as `inputProps`. Connect a checkbox with `checked: form.values.windowSeat` and `onCheckedChange: value => form.setValue('windowSeat', value === true)`.
2. Return an object of messages from a synchronous `validate(values)`. The form computes `valid` immediately. By default `errors` shows messages after a field blurs. Set `validateOn` to `'change'` or `'submit'` to change when messages appear. A submit attempt reveals all current errors.
3. Call `form.submit()`. Invalid drafts call `onInvalid` and skip the save. While a save is pending, a second press has no effect. Set `readOnly={form.pending}` on inputs if the draft should stay fixed.
4. In `onSubmit(values, signal)`, pass the signal to the request. Return field errors for a rejected draft. Resolve without errors for success. For a connection failure, throw and handle `status === 'error'` or `onError`. Editing the draft, resetting or leaving the screen cancels the pending submission and ignores late replies.

For a controlled form, supply `values` and `onValuesChange`. Each change proposes a new draft based on the last committed props. To replace several fields at once, update the draft in the owner. For an uncontrolled form, several `setValue` calls in the same event accumulate. `dirty` compares the top-level values against `defaultValues`. Treat nested values as immutable.

For a single operation, [AsyncButton](components.md#asyncbutton) supplies the abort signal to `onPress`. Use the render state to show progress and errors. Change `resetKey` when the target changes. For an operation requiring confirmation, [AlertDialog](components.md#alertdialog) accepts an asynchronous `onConfirm`. Resolve with `false` to keep it open, or throw to report a failure and allow another attempt.

## Large lists and pagination

Choose [useDataTable](components.md#usedatatable) for an in-memory collection. Render the returned rows with `FlatList`, key each row by a stable identifier and pass the selection through `extraData`. Sorting changes display order. Keeping row identity separate from list indices preserves the selection. The mobile demo uses this approach for 10,000 tickets.

For a remote collection, [InfiniteList](components.md#infinitelist) renders a `FlatList`. [useInfiniteList](components.md#useinfinitelist) lets you use your own list. Both call `loadPage({ cursor, signal })` with `null` on the first request. Return `{ items, nextCursor }`. A missing, null or repeated cursor stops pagination. Duplicate keys replace the previous row in place.

| Interaction | What to bind |
| --- | --- |
| Change a search term or filter | Change `queryKey` to discard the old pages and request the first page. The old response is ignored even if the request handler ignores cancellation. |
| Load another page | Connect `loadMore` to the list end or a button. For manual loading on `InfiniteList`, set `autoLoadMore={false}` and render a footer button. |
| Pull to refresh | Connect `refresh` and `status === 'refreshing'`. Existing rows stay visible until the new first page arrives. |
| Recover from a failed request | Show `retry` when `status === 'error'`. It repeats the failed operation, preserving previous rows on a failed append. |

## Styling and native replacements

Use `Parts` from `@madreir/react-native-headless-ui/parts` to apply `styles` or `components` to named elements. The [catalog](components.md) lists keys for each module. Type a replacement with `PartProps<'Rating.item'>`. Forward the complete props, including the ref, style, events and accessibility actions. Keep a replacement stable across renders so the native view retains focus. A nested provider overrides the nearest matching key, leaving other keys available.

Use `AnimatedParts` from `@madreir/react-native-headless-ui/reanimated` to apply animated styles. A custom component takes precedence over the animated host. Render an appropriate Reanimated view inside your replacement and pass the animated style through unchanged. For render-only controls such as Form, Countdown and ColorPicker, animate your own view. [Examples and type-safe replacement](https://madreir.github.io/@madreir/react-native-headless-ui/parts/)

## Reanimated

Use `useAnimatedState` to opt a component into Reanimated. Initialize it with the component's starting state, pass the result as `animation`, and read its `state` shared value in a worklet. State updates when React commits a change. Use `withTiming` or `withSpring` to get intermediate values on the UI thread. The ordinary props and render functions still provide React values for text, interaction, and accessibility. Treat the shared snapshot as an output. For controlled state, keep updating the React prop through its usual callback.

```tsx
import { Text } from 'react-native'
import { Checkbox, type CheckboxState } from '@madreir/react-native-headless-ui/checkbox'
import { useAnimatedState, useAnimatedStyle } from '@madreir/react-native-headless-ui/reanimated'
import { interpolateColor, useDerivedValue, withTiming } from 'react-native-reanimated'

export function EmailAlerts() {
  const animation = useAnimatedState<CheckboxState>({
    checked: false, pressed: false, focused: false, hovered: false, disabled: false,
  })
  const { state } = animation
  const checked = useDerivedValue(() => withTiming(state.get().checked === true ? 1 : 0, { duration: 240 }), [state])
  const pressed = useDerivedValue(() => withTiming(state.get().pressed ? 1 : 0, { duration: 120 }), [state])
  const motion = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(checked.get(), [0, 1], ['#f4f4f5', '#e0e7ff']),
    opacity: 1 - 0.3 * pressed.get(),
  }), [checked, pressed])

  return (
    <Checkbox accessibilityLabel="Email alerts" animation={animation}
      style={[{ alignSelf: 'flex-start', borderRadius: 8, padding: 12 }, motion]}>
      {({ checked }) => <Text>Email alerts {checked === true ? 'on' : 'off'}</Text>}
    </Checkbox>
  )
}
```

The `useAnimatedStyle` import from the library forwards Reanimated's style handle with a type that fits regular React Native `style` props. Pass the handle directly to an animated component or enabled part. Use `Animated.View`, `Animated.Text`, or other Reanimated hosts for elements you provide yourself. Configure Worklets when building a native app. Both imports use Reanimated 4 and Worklets. [Interactive example](./playground/#animated-checkbox) · [Reanimated shared values](https://docs.swmansion.com/react-native-reanimated/docs/core/useSharedValue/) · [Timing configuration](https://docs.swmansion.com/react-native-reanimated/docs/animations/withTiming/)

Map a mixed checkbox to an intermediate endpoint such as `0.5` if the design gives it its own appearance. `state.get().checked` carries the same `true`, `false`, or `'mixed'` value as the React render function.

| Component | Shared state and animated parts |
| --- | --- |
| `Pressable`, `Checkbox`, `Switch`, `Radio`, `ToggleGroupItem`, `Tab`, `Segment`, `AccordionTrigger`, `DialogBackdrop`, `DialogClose`, `PressFeedback` | Pass `animation` for `pressed`, `focused`, `hovered`, and `disabled`, plus any component state such as `checked`, `selected`, or `open`. The pressable `style` accepts animated styles. `Switch` also animates `trackStyle` and `thumbStyle`. `PressFeedback` keeps its outer scale effect. |
| `Field` | Pass `animation` for `value`, `focused`, `invalid`, and `disabled`. The root, built-in input, and labels accept animated styles. For `renderInput`, use a Reanimated input and forward the supplied props. |
| `RadioGroup`, `ToggleGroup`, `Tabs`, `TabList`, `SegmentedControl`, `SegmentList`, `TabPanel`, `Accordion`, `AccordionItem` | Pass `animation` for the group's `value`, a panel's `selected`, or an accordion item's `open` and `disabled`. The component's `style` animates its view. |
| `Select`, `Combobox`, `ActionSheet` | Pass `animation` for the trigger, search input, or sheet state and to enable animated styles on their parts. Use `optionAnimation` or `itemAnimation` to return a separate binding per option or action. Create bindings with hooks outside those callbacks. |
| `Dialog`, `DialogContent` | Pass `animation` to get `open`. Apply animated styles to `containerStyle` or the content `style`. The native modal controls dismissal and mounting. |
| `Slider` | Pass `animatedPosition={position}` to get the drag position from 0 to 1. Pass `animation` for the committed `value`, `min`, `max`, and `disabled`. |
| `Collapse`, `AccordionContent` | Pass `animatedHeight={height}` for interpolated height in layout units. `animation` provides `open`. |
| `BottomSheet`, `BottomSheetModal` | Supply `animatedPosition` and `animatedIndex`, or read them through `useBottomSheet()` or the handle/backdrop render components. Position follows the sheet each frame, while index is the current snap target. |
| `AnimatedNumber` | Pass `animatedValue={number}` to observe the numeric transition in either mode. In roll mode the shared number follows the numeric timing while the digits animate their rolls independently. |
| `Swipeable`, `useDragToSnap` | Swipeable action renderers receive Gesture Handler's progress and translation shared values. `useDragToSnap` returns its shared `position` and `animatedStyle`. |
| `LiquidGlassTabBar` | Pass `animatedIndex={index}` for the committed selection. UIKit animates the native tab bar. |

Use a separate binding for each mounted instance. A `Select` or `Combobox` option may mount only when its list is open. A shared state binding holds the last published snapshot when its component unmounts.

### Scroll and transitions with Reanimated

- Spread `useReanimatedScrollProgress(horizontal).scrollProps` on a Reanimated `Animated.ScrollView`. The hook returns `offset` in layout units and `progress` from 0 to 1.
- Pass `animation` and `scrollRef` returned by `useReanimatedCarousel<Item>(initialIndex)` to `Carousel`. Its shared `progress` tracks fractional slides as the list scrolls. The carousel's regular `onIndexChange` and pagination callback are also available.
- Pass normalized progress to `ReanimatedParallax`. Use `ReanimatedPresence` for mount and exit animations. Its optional `progress` shared value runs from 0 to 1.
- Place `ReanimatedTabIndicator` in `TabList` or `SegmentList`. Pass `animatedX` or `animatedWidth` to follow the moving indicator from another worklet.

## Toggle Group

Set a distinct string `value` on each `ToggleGroupItem`. Use `defaultValue` for an initial selection or pair `value` with `onValueChange` for controlled state. Both modes use an array of strings. In single-selection mode the group uses the first value. Press a selected item again to clear it. Use `required` to keep the last selection and `maxSelected` to cap a multiple selection. Set `disabled` on a group or individual item to prevent interaction.

Item styles and render functions receive `selected`, `pressed`, `focused`, `hovered`, and `disabled`. Give the group and each item an accessible name. On the web, Tab moves between buttons and Enter or Space toggles the focused item. [Interactive example](./playground/#toggle-group)

## Select

Control the modal separately with `open` and `onOpenChange`, or set `defaultOpen` for the initial presentation.

Pass an `accessibilityLabel` and an array of `options` with unique string `value`s, `label`s, and an optional `disabled` flag. Use `defaultValue` for an initial selection or pair `value` with `onValueChange` for controlled selection. Use `null` to show the `placeholder`. The trigger is disabled when all options are unavailable.

Use `triggerStyle`, `optionStyle`, `contentStyle`, `backdropStyle`, `cancelStyle`, and `textStyle` to style the control. `renderValue` receives the selected `option` and the `open` state. `renderOption` receives the option and its state, including `selected` and the web keyboard highlight `active`. Give `active` a visible style. Set `cancelLabel` to localize dismissal.

On the web, use arrows, Home, End, or type an option name to move the highlight. Enter or Space selects the highlighted option. Escape and Cancel dismiss the list. [Interactive example](./playground/#select) · [WAI-ARIA listbox pattern](https://www.w3.org/WAI/ARIA/apg/patterns/listbox/)

## Combobox

Observe edits with `onQueryChange` and the popup state with `onOpenChange`. Pass `query` and `open` to own either state. A closed input displays the selected label. Reopening it displays the supplied query, so clear a controlled draft in `onOpenChange` if it should expire. While fetching results, pass `busy` to hide stale matches. Use `renderEmpty` for a custom empty state and `inputProps` to customize the native input. If the results are already filtered by a server, pass `filterOption={() => true}`.

Pass `accessibilityLabel` and `options` with unique string `value`s, `label`s, and optional `disabled` flags. Set `defaultValue` for an initial selection or pair `value` with `onValueChange` for a controlled selection. A `null` value shows the `placeholder` when the input is empty.

The inline list opens when the field receives focus. Typing filters labels by case-insensitive substring. Pass `filterOption(option, query)` for custom matching. An empty query shows all options. Selecting an enabled option commits its `value` and displays its label. Leaving the field or pressing Escape on the web restores the committed label. Set `noResultsText` to localize an empty result.

Style the root with `style`, the field with `inputStyle` and `placeholderTextColor`, and the scrollable list with `listStyle`. Use `optionStyle`, `textStyle`, and `renderOption` for the rows. Row style and render callbacks receive `selected`, `active`, `pressed`, `focused`, `hovered`, and `disabled`. Give `active` a visible style for web keyboard navigation.

On the web, Arrow Down and Arrow Up highlight enabled options and Enter commits the highlight. Tab moves to the next control. On mobile, tap an option to select it and dismiss the keyboard. For a Combobox inside another `ScrollView`, set `keyboardShouldPersistTaps="handled"` on the ancestor so the first tap can select an option. [Interactive example](./playground/#combobox) · [WAI-ARIA combobox pattern](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/)

## Native overlays

Choose the container by the interaction. The app supplies the backdrop, typography, safe-area padding and visible affordances. Each example links to a standalone TSX file.

| Interaction | Control | What to provide |
| --- | --- | --- |
| Present custom content | [Dialog](components.md#dialog) or [useDialog](components.md#usedialog) | Pair a backdrop and content with an explicit close action. Set `dismissible={false}` to ignore the backdrop, Android Back and the accessibility escape gesture. |
| Confirm an operation | [AlertDialog](components.md#alertdialog) | Return a promise from `onConfirm(signal)`. Custom content receives `pending`, `error`, `confirm` and `cancel`. Keep a visible way to cancel when idle. |
| Anchor content to a trigger | [Popover](components.md#popover) | Pass `insets`, `side` and `align`. Use the render function's `anchorWidth` and actual `placement` for positioning details. The panel can flip when it runs out of space. |
| Pick an action | [Menu](components.md#menu) | Use stable item IDs. Set `checked` for a checkable entry and `closeOnSelect: false` to keep it open after a press. Set `presentation="sheet"` to anchor the list to the bottom. |
| Explain an icon | [Tooltip](components.md#tooltip) | Provide a text `label`. The trigger exposes it as an accessibility hint and supports a long press. Put essential instructions in persistent text. |
| Show side navigation | [Drawer](components.md#drawer) | Use `side="start"` or `side="end"` and a numeric width or a percentage. Connect the render function's `close` to a visible button. |

For a drawer containing horizontal gestures, `swipeToClose={false}` reserves the movement for your content. The panel still accepts backdrop presses and system dismissal when `dismissible` is true. Setting `dismissible={false}` disables all three dismissal paths. The explicit `close` callback remains available. A controlled drawer stays open until its owner accepts the change.

## Bottom Sheet

Snap points are visible heights expressed in pixels or percentages. Index `-1` closes the sheet. The sheet overlays its nearest positioned parent. Dynamic sizing adds a measured snap point based on `BottomSheetView` or a `BottomSheet` scrollable. Set `enableDynamicSizing={false}` to keep snap point indices fixed.

```tsx
import BottomSheet, { BottomSheetScrollView } from '@madreir/react-native-headless-ui/bottom-sheet'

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

Install the separate `@madreir/react-native-headless-ui-liquid-glass` package. It requires the React Native New Architecture on iOS. Build with Xcode 26 or later for Liquid Glass on iOS 26. The package gives older iOS versions the system tab bar available on those versions.

```tsx
import { LiquidGlassTabBar } from '@madreir/react-native-headless-ui-liquid-glass'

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

The [upcoming list](./playground/#upcoming) shows planned components and effects with a `Soon` status. Their public import paths are pending.

`SecureView` is a planned native container for sensitive content. The iOS design uses a secure UIKit container for its children. The Android design uses `FLAG_SECURE` on the containing window while the view is mounted. [Android window flags](https://developer.android.com/reference/android/view/WindowManager.LayoutParams#FLAG_SECURE)
