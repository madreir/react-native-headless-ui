import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'

const url = process.env.DOCS_URL ?? 'http://127.0.0.1:4173/'
const chrome = process.env.CHROME_BIN ?? (process.platform === 'darwin'
  ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' : 'chromium')
const profile = await mkdtemp(join(tmpdir(), 'headless-ui-chrome-'))
const capture = process.argv.includes('--capture')
const browser = spawn(chrome, [
  '--headless', '--disable-gpu', '--no-first-run', '--remote-debugging-port=0',
  '--user-data-dir=' + profile, 'about:blank',
], { stdio: 'ignore' })
const browserExited = new Promise((resolve) => {
  browser.once('error', resolve)
  browser.once('exit', resolve)
})

async function retry(callback, description) {
  let lastError
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      const value = await callback()
      if (value) return value
    } catch (error) {
      lastError = error
    }
    await delay(100)
  }
  throw new Error(description, { cause: lastError })
}

let socket
try {
  const port = await retry(async () => (await readFile(join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0], 'Chrome debug port')
  const pages = await fetch('http://127.0.0.1:' + port + '/json/list').then((response) => response.json())
  socket = new WebSocket(pages.find((page) => page.type === 'page').webSocketDebuggerUrl)
  await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true })
    socket.addEventListener('error', reject, { once: true })
  })
  let id = 0
  const pending = new Map()
  const exceptions = []
  socket.addEventListener('message', ({ data }) => {
    const response = JSON.parse(data)
    if (response.method === 'Runtime.exceptionThrown') {
      exceptions.push(response.params.exceptionDetails.exception?.description ?? response.params.exceptionDetails.text)
    }
    const reply = pending.get(response.id)
    if (reply) {
      pending.delete(response.id)
      if (response.error) reply.reject(new Error(response.error.message))
      else reply.resolve(response.result)
    }
  })
  const call = (method, params = {}) => new Promise((resolve, reject) => {
    pending.set(++id, { resolve, reject })
    socket.send(JSON.stringify({ id, method, params }))
  })
  const evaluate = async (expression) => {
    const evaluated = await call('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
    if (evaluated.exceptionDetails) throw new Error(evaluated.exceptionDetails.exception?.description ?? expression)
    return evaluated.result.value
  }
  const click = (label) => evaluate("document.querySelector('[aria-label=' + CSS.escape(" + JSON.stringify(label) + ") + ']')?.click()")
  const bounds = (expression) => evaluate(`(() => {
    const element = ${expression};
    element.scrollIntoView({ block: 'center' });
    return element.getBoundingClientRect().toJSON();
  })()`)
  const sendMouse = (type, x, y, buttons) => call('Input.dispatchMouseEvent', {
    type, x, y, button: buttons || type === 'mouseReleased' ? 'left' : 'none', buttons, clickCount: 1,
  })
  const drag = async (x, y, dx, dy) => {
    await sendMouse('mouseMoved', x, y, 0)
    await sendMouse('mousePressed', x, y, 1)
    const steps = Math.ceil(Math.hypot(dx, dy) / 5)
    for (let step = 1; step <= steps; step += 1) {
      await sendMouse('mouseMoved', x + dx * step / steps, y + dy * step / steps, 1)
      await delay(16)
    }
    await sendMouse('mouseReleased', x + dx, y + dy, 0)
  }

  await call('Runtime.enable')
  await call('Page.enable')
  await call('Emulation.setDeviceMetricsOverride', { width: 1360, height: 900, deviceScaleFactor: 2, mobile: false })
  await call('Page.navigate', { url })
  try {
    await retry(() => evaluate("Boolean(document.querySelector('#animated-number [aria-label=\"$1,234.50\"]'))"), 'Animated Number did not render')
    await evaluate('document.fonts.ready.then(() => true)')
    const packageName = '@madreir/react-native-headless-ui'
    assert.equal(await evaluate("document.querySelector('#setup pre').textContent"), 'npm install ' + packageName)
    const glass = await evaluate("Array.from(document.querySelectorAll('#liquid-glass pre'), el => el.textContent)")
    assert.equal(glass[0], 'npm install ' + packageName + '-liquid-glass')
    assert.ok(glass[1].includes("from '" + packageName + "-liquid-glass'"))
    await click('Add $18.25')
    await retry(() => evaluate("Boolean(document.querySelector('#animated-number [aria-label=\"$1,252.75\"]'))"), 'Animated Number did not update')
    await evaluate("Array.from(document.querySelectorAll('#animated-number [role=radio]')).find((element) => element.textContent === 'Count')?.click()")
    await retry(() => evaluate("document.querySelector('#animated-number input')?.value === '$1,252.75'"), 'Count mode did not render')
    await click('Subtract $18.25')
    await retry(() => evaluate("document.querySelector('#animated-number input')?.value === '$1,234.50'"), 'Count motion did not update the rendered value')
    await evaluate("Array.from(document.querySelectorAll('#animated-number [role=radio]')).find((element) => element.textContent === 'Roll')?.click()")

    await click('Next')
    await retry(() => evaluate("document.querySelector('#carousel [aria-label=Lichen]')?.getAttribute('aria-selected') === 'true'"), 'Carousel did not advance')
    await retry(() => evaluate(`(() => {
      const name = Array.from(document.querySelectorAll('#carousel [dir=auto]')).find((element) => element.textContent === 'Lichen');
      return Math.abs(new DOMMatrix(getComputedStyle(name.parentElement).transform).m41 - 16 / 3) < 0.05;
    })()`), 'Carousel shared scroll progress did not update Parallax')

    await click('Email alerts')
    await retry(() => evaluate("document.querySelector('[aria-label=\"Email alerts\"]')?.getAttribute('aria-checked') === 'true'"), 'Checkbox did not toggle')

    const animatedCheckbox = "document.querySelector('#animated-checkbox [role=checkbox]')"
    const checkboxColor = `getComputedStyle(${animatedCheckbox}).backgroundColor`
    const initialColor = 'rgb(50, 42, 64)'
    const checkedColor = 'rgb(101, 85, 42)'
    await retry(() => evaluate(`${checkboxColor} === '${initialColor}'`), 'Animated Checkbox did not show its initial color')
    const animatedBounds = await bounds(animatedCheckbox)
    const checkboxX = animatedBounds.x + animatedBounds.width / 2
    const checkboxY = animatedBounds.y + animatedBounds.height / 2
    await sendMouse('mouseMoved', checkboxX, checkboxY, 0)
    await delay(250)
    await sendMouse('mousePressed', checkboxX, checkboxY, 1)
    await retry(() => evaluate(`parseFloat(getComputedStyle(${animatedCheckbox}).opacity) < 0.95`), 'Animated Checkbox did not animate the pressed state')
    assert.equal(await evaluate(`${animatedCheckbox}.getAttribute('aria-checked')`), 'false')
    await evaluate(`
      window.checkboxColors = new Set();
      window.sampleCheckbox = setInterval(() => window.checkboxColors.add(${checkboxColor}), 16);
    `)
    await sendMouse('mouseReleased', checkboxX, checkboxY, 0)
    await retry(() => evaluate(`${checkboxColor} === '${checkedColor}' && ${animatedCheckbox}.getAttribute('aria-checked') === 'true'`), 'Animated Checkbox did not animate the checked state')
    assert.ok(await evaluate(`
      clearInterval(window.sampleCheckbox);
      [...window.checkboxColors].some((color) => color !== '${initialColor}' && color !== '${checkedColor}');
    `), 'Animated Checkbox jumped directly to the checked color')
    await retry(() => evaluate(`getComputedStyle(${animatedCheckbox}).opacity === '1'`), 'Animated Checkbox did not restore opacity after release')

    const volume = "document.querySelector('#controls [aria-label=Volume]')"
    const slider = await bounds(volume)
    await drag(slider.x + slider.width * 0.4, slider.y + slider.height / 2, slider.width * 0.4, 0)
    await retry(() => evaluate(`${volume}.getAttribute('aria-valuenow') === '80'`), 'Slider did not respond to dragging')
    await retry(() => evaluate(`Math.abs(Number(getComputedStyle(${volume}.firstElementChild.firstElementChild).opacity) - 0.92) < 0.01`), 'Slider animatedPosition did not update its fill')

    await click('Open bottom sheet')
    const sheetHeadingOffset = `(() => {
      const preview = document.querySelector('#sheets .preview').getBoundingClientRect();
      const heading = document.querySelector('#sheets [role=heading]').getBoundingClientRect();
      return heading.top - preview.bottom;
    })()`
    await retry(() => evaluate(`Math.abs(${sheetHeadingOffset} + 80) < 0.5`), 'Bottom Sheet did not open')
    const sheet = await bounds("document.querySelector('#sheets .preview')")
    await drag(sheet.x + sheet.width / 2, sheet.bottom - 100, 0, -130)
    await retry(() => evaluate(`Math.abs(${sheetHeadingOffset} + 210) < 0.5`), 'Bottom Sheet did not expand when dragged by its handle')
    await drag(sheet.x + sheet.width / 2, sheet.bottom - 244, 0, 230)
    await retry(() => evaluate(`${sheetHeadingOffset} >= 0`), 'Bottom Sheet did not close when dragged down')

    await click('Open action sheet')
    await retry(() => evaluate("document.body.textContent.includes('Manage demo item')"), 'Action Sheet did not open')
    await click('Archive')
    await retry(() => evaluate("document.querySelector('#sheets').textContent.includes('Item archived')"), 'Action Sheet action did not run')
    await retry(() => evaluate("!document.body.textContent.includes('Manage demo item')"), 'Action Sheet did not close')

    const row = await bounds("Array.from(document.querySelectorAll('#overlays div[dir=auto]')).find((element) => element.textContent === 'Swipe left to archive').parentElement")
    await drag(row.x + row.width * 0.85, row.y + row.height / 2, -row.width * 0.45, 0)
    const action = await retry(() => evaluate(`(() => {
      const button = Array.from(document.querySelectorAll('#overlays button')).find((element) => element.textContent === 'Archive');
      const rect = button.getBoundingClientRect();
      const x = rect.x + rect.width / 2;
      const y = rect.y + rect.height / 2;
      return button.contains(document.elementFromPoint(x, y)) ? { x, y } : null;
    })()`), 'Swipeable did not reveal its archive action')
    await sendMouse('mousePressed', action.x, action.y, 1)
    await sendMouse('mouseReleased', action.x, action.y, 0)
    await retry(() => evaluate("document.querySelector('#overlays').textContent.includes('Archived')"), 'Swipeable archive action did not run')

    const toggleButtons = (group) => `document.querySelectorAll('#toggle-group [role=group][aria-label="${group}"] [role=button]')`
    const toggleItem = (group, label) => `Array.from(${toggleButtons(group)}).find((button) => button.textContent === '${label}')`
    const selectedToggles = (group) => evaluate(`Array.from(${toggleButtons(group)})
      .filter((button) => button.getAttribute('aria-pressed') === 'true').map((button) => button.textContent)`)
    const calendar = 'Calendar view'
    const formatting = 'Text formatting'
    assert.deepEqual(await selectedToggles(calendar), ['Week'])
    await evaluate(`${toggleItem(calendar, 'Day')}.click()`)
    assert.deepEqual(await selectedToggles(calendar), ['Day'])
    await evaluate(`${toggleItem(calendar, 'Day')}.click()`)
    assert.deepEqual(await selectedToggles(calendar), [])

    const pressKey = async (key, code, windowsVirtualKeyCode, text) => {
      const event = { key, code, windowsVirtualKeyCode }
      await call('Input.dispatchKeyEvent', { ...event, type: text ? 'keyDown' : 'rawKeyDown', text })
      await call('Input.dispatchKeyEvent', { ...event, type: 'keyUp' })
    }
    await evaluate(`${toggleItem(calendar, 'Day')}.focus()`)
    await pressKey('Tab', 'Tab', 9)
    assert.ok(await evaluate(`document.activeElement === ${toggleItem(calendar, 'Week')}`))
    await pressKey('Enter', 'Enter', 13, '\r')
    assert.deepEqual(await selectedToggles(calendar), ['Week'])
    await pressKey(' ', 'Space', 32, ' ')
    assert.deepEqual(await selectedToggles(calendar), [])
    assert.equal(await evaluate(`${toggleItem(calendar, 'Week')}.hasAttribute('aria-checked')`), false)

    await evaluate(`${toggleItem(formatting, 'Italic')}.click()`)
    assert.deepEqual(await selectedToggles(formatting), ['Bold', 'Italic'])
    const underline = toggleItem(formatting, 'Underline')
    assert.equal(await evaluate(`${underline}.getAttribute('aria-disabled')`), 'true')
    await evaluate(`${underline}.click()`)
    assert.deepEqual(await selectedToggles(formatting), ['Bold', 'Italic'])
    await evaluate(`${toggleItem(formatting, 'Bold')}.click()`)
    assert.deepEqual(await selectedToggles(formatting), ['Italic'])

    const selectTrigger = "document.querySelector('#select [aria-haspopup=dialog]')"
    const listbox = "document.querySelector('[role=listbox][aria-label=\"Meeting time zone\"]')"
    const activeLabel = `document.getElementById(${listbox}.getAttribute('aria-activedescendant'))?.getAttribute('aria-label')`
    await evaluate(`${selectTrigger}.focus()`)
    await pressKey('Enter', 'Enter', 13, '\r')
    await retry(() => evaluate(`${listbox} && document.activeElement === ${listbox}`), 'Select did not move focus to its list')
    assert.equal(await evaluate(`${selectTrigger}.getAttribute('aria-expanded')`), 'true')
    assert.equal(await evaluate(activeLabel), 'UTC')
    const unavailableOption = "document.querySelector('[role=option][aria-label=Paris]')"
    assert.equal(await evaluate(`${unavailableOption}.getAttribute('aria-disabled')`), 'true')
    await evaluate(`${unavailableOption}.click()`)
    assert.equal(await evaluate(activeLabel), 'UTC')
    await pressKey('ArrowDown', 'ArrowDown', 40)
    assert.equal(await evaluate(activeLabel), 'London')
    await pressKey('ArrowDown', 'ArrowDown', 40)
    assert.equal(await evaluate(activeLabel), 'Berlin')
    await pressKey('End', 'End', 35)
    assert.equal(await evaluate(activeLabel), 'Sydney')
    await pressKey('Home', 'Home', 36)
    assert.equal(await evaluate(activeLabel), 'UTC')
    await pressKey('t', 'KeyT', 84, 't')
    assert.equal(await evaluate(activeLabel), 'Tokyo')
    await pressKey('Enter', 'Enter', 13, '\r')
    await retry(() => evaluate(`!${listbox} && document.activeElement === ${selectTrigger}`), 'Select did not restore focus after choosing an option')
    assert.equal(await evaluate(`${selectTrigger}.getAttribute('aria-label')`), 'Meeting time zone, Tokyo')

    await pressKey(' ', 'Space', 32, ' ')
    await retry(() => evaluate(`${listbox} && document.activeElement === ${listbox}`), 'Select did not reopen')
    assert.equal(await evaluate(activeLabel), 'Tokyo')
    assert.equal(await evaluate("document.querySelector('[role=option][aria-selected=true]')?.getAttribute('aria-label')"), 'Tokyo')
    await pressKey('ArrowUp', 'ArrowUp', 38)
    await pressKey('Escape', 'Escape', 27)
    await retry(() => evaluate(`!${listbox} && document.activeElement === ${selectTrigger}`), 'Escape did not dismiss Select')
    assert.equal(await evaluate(`${selectTrigger}.getAttribute('aria-label')`), 'Meeting time zone, Tokyo')

    await evaluate(`${selectTrigger}.click()`)
    await retry(() => evaluate(`Boolean(${listbox})`), 'Select did not open on click')
    await click('London')
    assert.equal(await evaluate(`${selectTrigger}.getAttribute('aria-label')`), 'Meeting time zone, London')

    await call('Emulation.setDeviceMetricsOverride', { width: 800, height: 460, deviceScaleFactor: 2, mobile: false })
    await evaluate(`${selectTrigger}.click()`)
    await retry(() => evaluate(`${listbox} && document.activeElement === ${listbox}`), 'Select did not focus its scrollable list')
    await pressKey('End', 'End', 35)
    await retry(() => evaluate(`${listbox}.scrollTop > 0 && ${activeLabel} === 'Sydney'`), 'Select did not scroll to its highlighted option')
    await pressKey('Tab', 'Tab', 9)
    assert.equal(await evaluate('document.activeElement.textContent'), 'Cancel')
    await pressKey('Enter', 'Enter', 13, '\r')
    await retry(() => evaluate(`!${listbox}`), 'Cancel did not dismiss Select')
    assert.equal(await evaluate(`${selectTrigger}.getAttribute('aria-label')`), 'Meeting time zone, London')

    await evaluate(`${selectTrigger}.click()`)
    await retry(() => evaluate(`Boolean(${listbox})`), 'Select did not reopen before backdrop press')
    await sendMouse('mousePressed', 24, 24, 1)
    await sendMouse('mouseReleased', 24, 24, 0)
    await retry(() => evaluate(`!${listbox}`), 'Backdrop press did not dismiss Select')

    const combobox = "document.querySelector('#combobox input[role=combobox]')"
    const suggestions = "document.querySelector('#combobox [role=listbox]')"
    const comboOption = (label) => `document.querySelector('#combobox [role=option][aria-label="${label}"]')`
    const comboActive = `document.getElementById(${combobox}.getAttribute('aria-activedescendant'))?.getAttribute('aria-label')`
    const comboLabels = () => evaluate("Array.from(document.querySelectorAll('#combobox [role=option]'), (option) => option.getAttribute('aria-label'))")
    await evaluate(`${combobox}.focus()`)
    await retry(() => evaluate(`Boolean(${suggestions})`), 'Combobox did not open on focus')
    assert.ok(await evaluate(`${combobox}.getAttribute('aria-controls') === ${suggestions}.id`))
    assert.equal(await evaluate(`${combobox}.getAttribute('aria-autocomplete')`), 'list')
    assert.equal(await evaluate(`${comboOption('Paris')}.getAttribute('aria-disabled')`), 'true')
    await pressKey('ArrowDown', 'ArrowDown', 40)
    assert.equal(await evaluate(comboActive), 'UTC')
    await pressKey('ArrowDown', 'ArrowDown', 40)
    await pressKey('ArrowDown', 'ArrowDown', 40)
    assert.equal(await evaluate(comboActive), 'Berlin')
    await pressKey('Escape', 'Escape', 27)
    assert.equal(await evaluate(`${combobox}.getAttribute('aria-expanded')`), 'false')
    await pressKey('ArrowUp', 'ArrowUp', 38)
    await retry(() => evaluate(`${suggestions}.scrollTop > 0 && ${comboActive} === 'Sydney'`), 'Combobox did not scroll to its highlight')
    assert.ok(await evaluate(`document.activeElement === ${combobox}`))

    await call('Input.insertText', { text: 'okY' })
    assert.deepEqual(await comboLabels(), ['Tokyo'])
    assert.equal(await evaluate(`${combobox}.hasAttribute('aria-activedescendant')`), false)
    await pressKey('ArrowDown', 'ArrowDown', 40)
    assert.equal(await evaluate(`${comboOption('Tokyo')}.getAttribute('aria-selected')`), 'true')
    await evaluate(`${combobox}.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true, isComposing: true }))`)
    assert.equal(await evaluate(`${combobox}.value`), 'okY')
    await pressKey('Enter', 'Enter', 13, '\r')
    await retry(() => evaluate(`!${suggestions} && ${combobox}.value === 'Tokyo'`), 'Combobox did not commit the keyboard choice')
    assert.ok(await evaluate(`document.activeElement === ${combobox}`))

    await evaluate(`${combobox}.select()`)
    await call('Input.insertText', { text: 'missing' })
    assert.equal(await evaluate(`${combobox}.getAttribute('aria-expanded')`), 'false')
    assert.equal(await evaluate("document.querySelector('#combobox [aria-live=polite]').textContent"), 'No results')
    await pressKey('Escape', 'Escape', 27)
    assert.equal(await evaluate(`${combobox}.value`), 'Tokyo')

    await pressKey('ArrowDown', 'ArrowDown', 40)
    assert.equal(await evaluate(comboActive), 'UTC')
    const clickOption = async (label) => {
      const { x, y, width, height } = await bounds(comboOption(label))
      await sendMouse('mousePressed', x + width / 2, y + height / 2, 1)
      await sendMouse('mouseReleased', x + width / 2, y + height / 2, 0)
    }
    await clickOption('Paris')
    assert.equal(await evaluate(`${combobox}.value`), 'Tokyo')
    assert.equal(await evaluate(`${combobox}.getAttribute('aria-expanded')`), 'true')
    await clickOption('London')
    await retry(() => evaluate(`!${suggestions} && ${combobox}.value === 'London'`), 'Combobox did not commit the pointer choice')
    assert.ok(await evaluate(`document.activeElement === ${combobox}`))

    await evaluate(`${combobox}.select()`)
    await call('Input.insertText', { text: 'ber' })
    assert.deepEqual(await comboLabels(), ['Berlin'])
    await pressKey('Tab', 'Tab', 9)
    await retry(() => evaluate(`!${suggestions} && ${combobox}.value === 'London'`), 'Combobox did not restore the committed label on blur')
    assert.ok(await evaluate("document.activeElement === document.querySelector('#combobox summary')"))
    await call('Emulation.setDeviceMetricsOverride', { width: 1360, height: 900, deviceScaleFactor: 2, mobile: false })

    const agentIndex = await fetch(new URL('llms.txt', url))
    const agentApi = await fetch(new URL('api.md', url))
    assert.equal(agentIndex.status, 200)
    assert.match(await agentIndex.text(), /API and integration guide/)
    const api = await agentApi.text()
    assert.match(api, /Gorhom-style/)
    assert.match(api, /ToggleGroupItem/)
    assert.match(api, /## Select/)
    assert.match(api, /## Combobox/)
    assert.ok(await evaluate("document.querySelectorAll('#upcoming [aria-disabled=true]').length >= 3"))
    for (const label of [
      'Animated Number running in the browser', 'Carousel running in the browser', 'Liquid Glass tab bar running on iOS',
      'Select open in the iOS demo', 'Combobox filtering time zones on iOS',
    ]) {
      await retry(() => evaluate(`(() => {
        const image = Array.from(document.querySelectorAll('#media img')).find((element) => element.alt === ${JSON.stringify(label)});
        image?.scrollIntoView({ block: 'center' });
        return image?.naturalWidth > 0;
      })()`), `Screenshot did not load for ${label}`)
    }
    assert.deepEqual(exceptions, [])
  } catch (error) {
    throw new Error(error.message + (exceptions.length ? '\n' + exceptions.join('\n') : ''), { cause: error })
  }

  if (capture) {
    await delay(500)
    await mkdir('docs/src/media', { recursive: true })
    for (const id of ['animated-number', 'carousel']) {
      const selector = JSON.stringify('#' + id + ' .preview')
      const clip = await evaluate("(() => { const r = document.querySelector(" + selector + ").getBoundingClientRect(); return { x: r.x + scrollX, y: r.y + scrollY, width: r.width, height: r.height, scale: 1 }; })()")
      const { data } = await call('Page.captureScreenshot', { format: 'webp', quality: 90, clip, captureBeyondViewport: true })
      await writeFile('docs/src/media/' + id + '.webp', Buffer.from(data, 'base64'))
    }
  }
  console.log('React Native Web examples and LLM docs passed')
} finally {
  socket?.close()
  browser.kill()
  await Promise.race([browserExited, delay(2000)])
  await rm(profile, { recursive: true, force: true })
}
