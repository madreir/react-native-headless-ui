import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { parseArgs } from 'node:util'

const { values } = parseArgs({ options: { device: { type: 'string', default: process.env.ANDROID_SERIAL } } })
if (!values.device) throw new Error('Pass --device <Android serial> with the standalone demo installed.')

export function adb(...args) {
  return execFileSync('adb', ['-s', values.device, ...args.map(String)], {
    encoding: 'utf8', timeout: 20000, maxBuffer: 4 * 1024 * 1024,
  })
}

export function open(id) {
  adb('shell', 'am', 'start', '-W', '-a', 'android.intent.action.VIEW', '-d',
    'headless-ui-demo://component/' + id, 'dev.headlessui.demo')
}

export function snapshot(label) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const xml = adb('exec-out', 'uiautomator', 'dump', '/dev/tty')
    const nodes = new Map()
    for (const [node] of xml.matchAll(/<node\b[^>]+>/g)) {
      if (!node.includes('package="dev.headlessui.demo"')) continue
      const box = node.match(/bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/)
      if (!box) continue
      const [left, top, right, bottom] = box.slice(1).map(Number)
      const attributes = Object.fromEntries([...node.matchAll(/([\w-]+)="([^"]*)"/g)].map(([, key, value]) => [key, value]))
      for (const name of [attributes['resource-id'], attributes['content-desc'], attributes.text]) {
        if (name && !nodes.has(name)) nodes.set(name, { left, top, right, bottom, attributes })
      }
    }
    if (nodes.has(label)) return (name) => {
      assert(nodes.has(name), 'Missing node ' + name)
      return nodes.get(name)
    }
  }
  throw new Error('No Android accessibility node for ' + label)
}

export function point(rect, fraction = 0.5) {
  return [Math.round(rect.left + (rect.right - rect.left) * fraction), Math.round((rect.top + rect.bottom) / 2)]
}

export function tap(name, view = snapshot(name)) {
  adb('shell', 'input', 'tap', ...point(view(name)))
}
