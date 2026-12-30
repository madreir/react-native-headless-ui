import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import metro from 'metro'
import metroConfig from '@react-native/metro-config'
import { registry } from '../packages/mcp/src/catalog.mjs'

const root = fileURLToPath(new URL('..', import.meta.url))
const fixture = realpathSync(mkdtempSync(join(tmpdir(), 'headless-ui-metro-')))
const name = 'react-native-headless-ui'
const installed = join(fixture, 'node_modules', name)
const mapSources = (map) => map.sources ?? map.sections.flatMap(({ map }) => mapSources(map))

try {
  const packed = JSON.parse(execFileSync('npm', [
    'pack', '--ignore-scripts', '--json', '--pack-destination', fixture,
  ], { cwd: root, encoding: 'utf8' }))[0]
  mkdirSync(installed, { recursive: true })
  execFileSync('tar', ['-xzf', join(fixture, packed.filename), '-C', installed, '--strip-components', '1'])
  const pkg = JSON.parse(readFileSync(join(installed, 'package.json'), 'utf8'))
  assert.equal(pkg.sideEffects, false)
  assert.ok(packed.files.every(({ path }) => !/^(docs|ios|packages|node_modules)\//.test(path)))

  const config = metroConfig.mergeConfig(metroConfig.getDefaultConfig(fixture), {
    maxWorkers: 2,
    // The consumer gets the packed library and its installed peers. Avoid
    // crawling native build products that Xcode and Gradle replace in place.
    watchFolders: [fixture, join(root, 'node_modules')],
    resolver: {
      nodeModulesPaths: [join(root, 'node_modules')],
      useWatchman: false,
    },
    reporter: { update() {} },
  })

  const excluded = ['react-native-svg', 'react-native-headless-ui-liquid-glass', 'react-native-web',
    '@modelcontextprotocol', 'lucide-react-native', 'expo-clipboard']
  async function build(filename, code, platform) {
    const entry = join(fixture, filename)
    writeFileSync(entry, code)
    const output = await metro.runBuild(config, { entry, platform, dev: false, minify: true, sourceMap: true, sourceMapUrl: 'bundle.map' })
    const sources = mapSources(JSON.parse(output.map))
    for (const dependency of excluded) {
      assert.ok(!sources.some((source) => source.includes('/' + dependency + '/')), dependency + ' found in ' + filename)
    }
    return { sources, bytes: Buffer.byteLength(output.code) }
  }

  async function single(subpath, identifier, expected, platform, peers) {
    const code = "import { " + identifier + " } from '" + name + '/' + subpath + "';\nglobalThis.example = " + identifier + ';\n'
    const { sources, bytes } = await build('index-' + subpath.replaceAll('/', '-') + '.js', code, platform)
    const distMarker = '/' + name + '/dist/'
    const modules = sources.filter((path) => path.includes(distMarker))
      .map((path) => path.split(distMarker)[1].replace(/\.js$/, '')).sort()
    assert.deepEqual(modules, expected.toSorted(), platform + ' ' + subpath)
    for (const peer of Object.keys(pkg.peerDependenciesMeta)) {
      const included = sources.some((path) => path.includes('/' + peer + '/'))
      assert.equal(included, peers.includes(peer), [platform, subpath, peer].join(' '))
    }
    return { modules, bytes }
  }

  for (const [subpath, identifier, expected, platform, reanimated = false] of [
    ['checkbox', 'Checkbox', ['checkbox', 'internal/animation', 'internal/state', 'pressable'], 'ios'],
    ['toggle-group', 'ToggleGroupItem', ['toggle-group', 'internal/animation', 'internal/state', 'pressable'], 'ios'],
    ['select', 'Select', ['select', 'dialog', 'internal/animation', 'internal/state', 'pressable'], 'android'],
    ['combobox', 'Combobox', ['combobox', 'internal/animation', 'internal/state', 'pressable'], 'ios'],
    ['carousel', 'Carousel', ['carousel', 'internal/animation', 'internal/geometry', 'internal/motion'], 'android'],
    ['otp-input', 'OtpInput', ['otp-input', 'internal/code', 'internal/state'], 'android'],
    ['calendar', 'Calendar', ['calendar', 'internal/calendar', 'internal/state', 'internal/animation', 'pressable'], 'ios'],
    ['menu', 'Menu', ['menu', 'popover', 'internal/animation', 'internal/placement', 'internal/geometry', 'internal/state', 'pressable'], 'android'],
    ['reanimated', 'useAnimatedState', ['reanimated', 'internal/animation'], 'ios', true],
  ]) {
    const peers = reanimated ? ['react-native-reanimated', 'react-native-worklets'] : []
    const { modules, bytes } = await single(subpath, identifier, [...expected, 'internal/parts'], platform, peers)
    console.log(platform + ' ' + identifier + ': ' + modules.join(', ') + ' (' + bytes + ' bytes total)')
  }

  for (const platform of ['ios', 'android']) {
    for (const all of [false, true]) {
      const entries = registry.items.filter((item) => all || !item.peers.length)
      const code = entries.map((item, index) =>
        "import * as M" + index + " from '" + item.path + "'; globalThis.M" + index + " = M" + index + ";"
      ).join('\n')
      const { sources, bytes } = await build('catalog-' + platform + '-' + Number(all) + '.js', code, platform)
      for (const item of entries) {
        const path = pkg.exports['./' + item.id].default.slice(1)
        assert.ok(sources.some((source) => source.endsWith('/' + name + path)), 'Missing entry ' + item.id)
      }
      for (const dependency of Object.keys(pkg.peerDependenciesMeta)) {
        assert.equal(sources.some((source) => source.includes('/' + dependency + '/')), all, dependency)
      }
      console.log(platform + ' ' + entries.length + ' public paths (' + bytes + ' bytes total)')
    }
  }
  // The small checks above are independent of the catalog. For a release,
  // also compare every entry and peer reported by MCP with both source maps.
  if (process.argv.includes('--matrix')) {
    for (const { id, name: symbol, modules, peers } of registry.items) {
      for (const platform of ['ios', 'android']) {
        const { bytes } = await single(id, symbol, modules, platform, peers)
        console.log('matrix', platform, id, symbol, modules.length, bytes)
      }
    }
  }
} finally {
  rmSync(fixture, { recursive: true, force: true })
}
