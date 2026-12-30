import { StrictMode, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import entries from '../../examples/catalog.json'
import { name as packageName, version } from '../../package.json'
import { AnimatedCheckboxDemo, CarouselDemo, ComboboxDemo, ControlsDemo, NumberDemo, OverlayDemo, SelectDemo, SheetsDemo, ToggleGroupDemo } from '../../examples/showcase'
import './styles.css'

const groups = [
  { title: 'Guide', entries: [['Setup', 'setup'], ['Bundle size', 'bundle-size'], ['Liquid Glass', 'liquid-glass']] },
  { title: 'Live examples', entries: [
    ['Animated Number', 'animated-number'], ['Carousel', 'carousel'], ['Controls', 'controls'],
    ['Bottom Sheet & Actions', 'sheets'], ['Dialog, Accordion & Swipe', 'overlays'], ['Toggle Group', 'toggle-group'], ['Select', 'select'],
    ['Combobox', 'combobox'], ['Animated Checkbox', 'animated-checkbox'],
  ] },
  { title: 'Reference', entries: [['Public imports', 'reference'], ['Media', 'media'], ['Upcoming', 'upcoming']] },
]

const upcoming = ['SecureView', 'Progress Ring', 'Animated Text', 'Stagger', 'Shake', 'Pulse']

const reference = [
  ['pressable', 'Pressable', 'State-based rendering for pressed, focused, hovered and disabled controls.'],
  ['field', 'Field', 'Label, description and validation for a TextInput or a custom input.'],
  ['checkbox', 'Checkbox', 'Controlled or uncontrolled boolean and mixed state.'],
  ['switch', 'Switch', 'Controlled or uncontrolled state with independent track and thumb styles.'],
  ['radio-group', 'RadioGroup, Radio', 'Single selection combined with separate trigger styles.'],
  ['toggle-group', 'ToggleGroup, ToggleGroupItem', 'Toggle one or several items with state-based styles.'],
  ['select', 'Select', 'Choose a value from a scrollable modal list.'],
  ['combobox', 'Combobox', 'Search and choose a value from a list of suggestions.'],
  ['slider', 'Slider', 'Tap and drag with native gestures. Commits the selected value on release.'],
  ['tabs', 'Tabs, TabList, Tab, TabPanel, TabIndicator', 'Selected panels and an optional animated indicator.'],
  ['segmented-control', 'SegmentedControl, SegmentList, Segment, SegmentIndicator', 'Single-selection control with a sliding indicator.'],
  ['accordion', 'Accordion, AccordionItem, AccordionTrigger, AccordionContent', 'Single or multiple panels animated to their measured height.'],
  ['dialog', 'Dialog, DialogBackdrop, DialogContent, DialogClose', 'Native modal container with an optional trigger and independently styled parts.'],
  ['bottom-sheet', 'BottomSheet, BottomSheetModal, BottomSheetScrollView', 'Drag between stops, coordinate scrollables and control through a ref.'],
  ['action-sheet', 'ActionSheet', 'Async and destructive actions composed on a BottomSheetModal.'],
  ['carousel', 'Carousel', 'Virtualized snapping, optional looping and animated pagination progress.'],
  ['swipeable', 'Swipeable', 'Gesture Handler’s Reanimated swipeable primitive with customizable actions.'],
  ['animated-number', 'AnimatedNumber', 'Format a number and animate it by counting or rolling digits.'],
  ['press-feedback', 'PressFeedback', 'A configurable spring scale for pressables.'],
  ['presence', 'Presence', 'Mount and unmount with opacity, translation and scale.'],
  ['collapse', 'Collapse', 'Animate content to its measured height.'],
  ['drag-to-snap', 'useDragToSnap', 'Drag along one axis and settle at the nearest projected snap point.'],
  ['scroll-progress', 'useScrollProgress', 'Drive an animated value directly from a scroll view.'],
  ['parallax', 'Parallax', 'Apply an offset linked to animated progress.'],
  ['parts', 'Parts, usePressableState', 'Style or replace named native parts in a subtree.'],
  ['reanimated/drawer', 'ReanimatedDrawer', 'Track a drawer gesture and transition with a shared value.'],
  ['reanimated', 'AnimatedParts, useAnimatedState, useAnimatedStyle', 'Opt components into shared state and animated styles.'],
  ['reanimated/motion', 'Reanimated scroll and motion', 'Shared scroll progress and Reanimated effects.'],
]
for (const { id, name, summary } of entries) {
  if (!reference.some(([path]) => path === id)) reference.push([id, name, summary])
}

function Code({ children }: { children: string }) {
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    if (!copied) return
    const timeout = setTimeout(() => setCopied(false), 1200)
    return () => clearTimeout(timeout)
  }, [copied])
  return (
    <div className="code">
      <pre><code>{children}</code></pre>
      <button type="button" onClick={async () => {
        try { await navigator.clipboard.writeText(children); setCopied(true) }
        catch { setCopied(false) }
      }}>{copied ? 'Copied' : 'Copy'}</button>
    </div>
  )
}

function Example({ id, title, children, code, className = '' }: {
  id: string; title: string; children: ReactNode; code: string; className?: string
}) {
  return (
    <section id={id} className={'example ' + className}>
      <div className="example-title"><h3>{title}</h3><span>Interactive</span></div>
      <div className="preview">{children}</div>
      <details><summary>View source</summary><Code>{code}</Code></details>
    </section>
  )
}

const capturedMedia = Object.entries(import.meta.glob('./media/*.{webp,png,mp4}', { eager: true, import: 'default', query: '?url' }))
const mediaLabels: Record<string, string> = {
  'animated-number': 'Animated Number running in the browser',
  'carousel': 'Carousel running in the browser',
  'liquid-glass': 'Liquid Glass tab bar running on iOS',
  'select': 'Select open in the iOS demo',
  'combobox': 'Combobox filtering time zones on iOS',
}

function App() {
  const [hash, setHash] = useState(location.hash.slice(1) || 'setup')
  useEffect(() => {
    const update = () => setHash(location.hash.slice(1) || 'setup')
    window.addEventListener('hashchange', update)
    return () => window.removeEventListener('hashchange', update)
  }, [])

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <header className="top">
        <a href="#" className="wordmark"><span aria-hidden="true" className="mark"><i /><i /><i /></span>Headless UI<span className="rn-label">React Native</span></a>
        <div className="top-links"><a href="#examples">Playground</a><a href="#reference">API</a><a href="https://madreir.github.io/react-native-headless-ui/">Guide</a><a href="./llms.txt">LLM docs</a><span>v{version}</span></div>
      </header>
      <div className="layout">
        <aside aria-label="Documentation navigation">
          {groups.map((group) => (
            <nav key={group.title} aria-label={group.title}>
              <h2>{group.title}</h2>
              <ul>{group.entries.map(([title, target]) => (
                <li key={title}>{target ? (
                  <a href={'#' + target} aria-current={hash === target ? 'location' : undefined}>{title}</a>
                ) : (
                  <span className="soon" aria-disabled="true">{title}<small>Soon</small></span>
                )}</li>
              ))}</ul>
            </nav>
          ))}
        </aside>
        <main>
          <section id="setup" className="hero">
            <p className="eyebrow">React Native component library</p>
            <h1>Headless UI for<br /><em>native interactions.</em></h1>
            <p>Controls, sheets, and motion with flexible styling. Try the components on the web and import each one by its own package path.</p>
            <p>Install the <a href={'https://www.npmjs.com/package/' + packageName}>npm package</a> in your React Native app.</p>
            <Code>{'npm install ' + packageName}</Code>
          </section>
          <section id="examples" className="section">
            <h2>Playground</h2>
            <p className="intro">These previews render the same package exports through React Native Web. The Expo demo includes all components and effects on mobile.</p>
            <div className="examples">
              <Example id="animated-number" title="Animated Number" code={numberExample}><NumberDemo /></Example>
              <Example id="carousel" title="Carousel" code={carouselExample}><CarouselDemo /></Example>
              <Example id="controls" title="Form controls" code={controlsExample}><ControlsDemo /></Example>
              <Example id="sheets" title="Bottom Sheet & Actions" code={sheetExample}><SheetsDemo /></Example>
              <Example id="overlays" title="Dialog, Accordion & Swipe" className="wide" code={overlayExample}><OverlayDemo /></Example>
              <Example id="toggle-group" title="Toggle Group" code={toggleExample}><ToggleGroupDemo /></Example>
              <Example id="select" title="Select" code={selectExample}><SelectDemo /></Example>
              <Example id="combobox" title="Combobox" code={comboboxExample}><ComboboxDemo /></Example>
              <Example id="animated-checkbox" title="Animated Checkbox" code={animatedCheckboxExample}><AnimatedCheckboxDemo /></Example>
            </div>
          </section>
          <section id="bundle-size" className="section prose">
            <h2>Bundle size</h2>
            <p>Import by subpath to give Metro a direct entry to each component. For example, the checkbox imports its pressable and state helper. Gesture Handler, Reanimated, and Worklets are optional peer dependencies for components that use them.</p>
            <Code>{importExample}</Code>
            <p>The package ships ESM and declares <code>sideEffects: false</code>. Subpaths also work with standard Metro resolution, where the selected entry determines the module graph. Run <code>npm run test:bundle</code> to inspect production Metro source maps.</p>
            <p>For gesture components, wrap the app in <code>GestureHandlerRootView</code>. Install versions of Reanimated and Worklets compatible with your app. React Native CLI setups need <code>react-native-worklets/plugin</code> at the end of the Babel plugins list. Expo integrations can use the versions selected by <code>npx expo install</code>.</p>
          </section>
          <section id="liquid-glass" className="section prose">
            <h2>Liquid Glass Tab Bar <small className="native">iOS</small></h2>
            <p>The optional native package mounts a UIKit tab controller. iOS 26 and Xcode 26 enable its system glass appearance. Give it one child view per tab and configure icons with SF Symbol names. The web playground covers the headless <code>Tabs</code> controls.</p>
            <Code>{'npm install ' + packageName + '-liquid-glass'}</Code>
            <p>Use React Native 0.82 or later and rebuild your native app after installation.</p>
            <Code>{glassExample}</Code>
            <p className="source-links"><a href="https://developer.apple.com/documentation/technologyoverviews/adopting-liquid-glass">Apple’s Liquid Glass guide</a><a href="https://github.com/callstack/liquid-glass">Callstack’s Liquid Glass reference</a></p>
          </section>
          <section id="reference" className="section">
            <h2>Public imports</h2>
            <p className="intro">Use <code>{packageName}/</code> followed by the path in the first column. See the <a href="./components.md">React Native recipes</a> and <a href="./mcp.md">MCP setup</a>.</p>
            <div className="table-wrap">
              <table><thead><tr><th>Subpath</th><th>Exports</th><th>Behavior</th></tr></thead>
              <tbody>{reference.map(([path, name, details]) => <tr key={path}><th scope="row"><a href={'https://madreir.github.io/react-native-headless-ui/components/' + path.replaceAll('/', '-') + '/'}><code>{path}</code></a></th><td>{name}</td><td>{details}</td></tr>)}</tbody></table>
            </div>
          </section>
          <section id="media" className="section">
            <h2>Media</h2>
            {capturedMedia.length ? (
              <div className="examples">
                {capturedMedia.map(([path, url]) => {
                  const name = path.split('/').at(-1)?.split('.')[0] ?? ''
                  const label = mediaLabels[name] ?? name
                  const portrait = name === 'liquid-glass' || name === 'select' || name === 'combobox'
                  return <figure key={path} className={portrait ? 'portrait-media' : undefined}>{path.endsWith('.mp4')
                    ? <video src={String(url)} controls muted playsInline aria-label={label} />
                    : <img src={String(url)} alt={label} loading="lazy" />}
                    <figcaption>{label}</figcaption>
                  </figure>
                })}
              </div>
            ) : <p className="intro">Screen recordings will appear here when available. You can try the <a href="#examples">live examples</a> now.</p>}
          </section>
          <section id="upcoming" className="section">
            <h2>Upcoming</h2>
            <ul className="upcoming-list">
              {upcoming.map((name) => <li key={name}><span aria-disabled="true">{name}<small>Soon</small></span></li>)}
            </ul>
          </section>
          <footer>{packageName} · v{version}</footer>
        </main>
      </div>
    </GestureHandlerRootView>
  )
}

const importExample = "import { Checkbox } from '@madreir/react-native-headless-ui/checkbox'\nimport { Carousel } from '@madreir/react-native-headless-ui/carousel'"
const numberExample = "import { AnimatedNumber } from '@madreir/react-native-headless-ui/animated-number'\n\n<AnimatedNumber\n  value={balance}\n  mode=\"roll\"\n  locale=\"en-US\"\n  formatOptions={{ style: 'currency', currency: 'USD' }}\n  lineHeight={62}\n  textStyle={{ fontSize: 53 }}\n/>"
const carouselExample = "import { Carousel } from '@madreir/react-native-headless-ui/carousel'\n\n<Carousel\n  data={swatches}\n  itemWidth={275}\n  gap={12}\n  renderItem={({ item }) => <Swatch {...item} />}\n  onIndexChange={setIndex}\n/>"
const controlsExample = "import { Checkbox } from '@madreir/react-native-headless-ui/checkbox'\n\n<Checkbox style={({ pressed }) => [styles.row, pressed && styles.pressed]}>\n  {({ checked }) => <Label checked={checked}>Email alerts</Label>}\n</Checkbox>"
const animatedCheckboxExample = `import { Checkbox, type CheckboxState } from '@madreir/react-native-headless-ui/checkbox'
import { useAnimatedState, useAnimatedStyle } from '@madreir/react-native-headless-ui/reanimated'
import { interpolateColor, useDerivedValue, withTiming } from 'react-native-reanimated'

const animation = useAnimatedState<CheckboxState>({
  checked: false, pressed: false, focused: false, hovered: false, disabled: false,
})
const { state } = animation
const progress = useDerivedValue(() => withTiming(state.get().checked === true ? 1 : 0), [state])
const motion = useAnimatedStyle(() => ({
  backgroundColor: interpolateColor(progress.get(), [0, 1], ['#322a40', '#65552a']),
}), [progress])

<Checkbox accessibilityLabel="Email alerts" animation={animation} style={[styles.checkbox, motion]}>
  {({ checked }) => <Text>Email alerts {checked === true ? 'on' : 'off'}</Text>}
</Checkbox>`
const toggleExample = `import { ToggleGroup, ToggleGroupItem } from '@madreir/react-native-headless-ui/toggle-group'

<ToggleGroup multiple defaultValue={['bold']} accessibilityLabel="Text formatting">
  <ToggleGroupItem value="bold" style={({ selected }) => [styles.item, selected && styles.active]}>
    <Text>Bold</Text>
  </ToggleGroupItem>
  <ToggleGroupItem value="italic" style={({ selected }) => [styles.item, selected && styles.active]}>
    <Text>Italic</Text>
  </ToggleGroupItem>
</ToggleGroup>`
const selectExample = `import { Select } from '@madreir/react-native-headless-ui/select'

<Select
  accessibilityLabel="Meeting time zone"
  placeholder="Choose a time zone"
  options={[
    { value: 'UTC', label: 'UTC' },
    { value: 'Asia/Tokyo', label: 'Tokyo' },
  ]}
  value={timeZone}
  onValueChange={setTimeZone}
  triggerStyle={styles.trigger}
  contentStyle={styles.content}
  optionStyle={({ active, selected }) => [
    styles.option, selected && styles.selected, active && styles.focused,
  ]}
/>`
const comboboxExample = `import { Combobox } from '@madreir/react-native-headless-ui/combobox'

<Combobox
  accessibilityLabel="Search time zones"
  placeholder="Type a city"
  options={[
    { value: 'Europe/London', label: 'London' },
    { value: 'Asia/Tokyo', label: 'Tokyo' },
  ]}
  value={timeZone}
  onValueChange={setTimeZone}
  inputStyle={styles.input}
  listStyle={styles.list}
  optionStyle={({ active, selected }) => [
    styles.option, selected && styles.selected, active && styles.focused,
  ]}
/>`
const sheetExample = "import BottomSheet, { BottomSheetScrollView } from '@madreir/react-native-headless-ui/bottom-sheet'\n\n<BottomSheet ref={sheet} index={-1} snapPoints={[120, 250]}\n  enableDynamicSizing={false} enablePanDownToClose>\n  <BottomSheetScrollView>{content}</BottomSheetScrollView>\n</BottomSheet>\n\n// Open at the second snap point.\nsheet.current?.snapToIndex(1)"
const overlayExample = "import { Dialog, DialogBackdrop, DialogContent } from '@madreir/react-native-headless-ui/dialog'\n\n<Dialog open={open} onOpenChange={setOpen}>\n  <DialogBackdrop style={styles.backdrop} />\n  <DialogContent>{content}</DialogContent>\n</Dialog>"
const glassExample = "import { LiquidGlassTabBar } from '@madreir/react-native-headless-ui-liquid-glass'\n\n<LiquidGlassTabBar\n  tabs={[\n    { key: 'home', title: 'Home', systemImage: 'house' },\n    { key: 'profile', title: 'Profile', systemImage: 'person' },\n  ]}\n  minimizeBehavior=\"onScrollDown\"\n>\n  <Home />\n  <Profile />\n</LiquidGlassTabBar>"

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
