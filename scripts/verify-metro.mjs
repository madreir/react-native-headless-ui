import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import metro from 'metro'
import metroConfig from '@react-native/metro-config'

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
    watchFolders: [fixture, root],
    resolver: {
      nodeModulesPaths: [join(root, 'node_modules')],
      useWatchman: false,
    },
    reporter: { update() {} },
  })

  for (const [subpath, identifier, expected, platform] of [
    ['checkbox', 'Checkbox', ['checkbox', 'internal/state', 'pressable'], 'ios'],
    ['toggle-group', 'ToggleGroupItem', ['toggle-group', 'internal/state', 'pressable'], 'ios'],
    ['select', 'Select', ['select', 'dialog', 'internal/state', 'pressable'], 'android'],
    ['combobox', 'Combobox', ['combobox', 'internal/state', 'pressable'], 'ios'],
    ['carousel', 'Carousel', ['carousel', 'internal/geometry', 'internal/motion'], 'android'],
  ]) {
    const entry = join(fixture, 'index-' + subpath + '.js')
    writeFileSync(entry, "import { " + identifier + " } from '" + name + '/' + subpath + "';\nglobalThis.example = " + identifier + ';\n')
    const bundle = await metro.runBuild(config, { entry, platform, dev: false, minify: true, sourceMap: true, sourceMapUrl: 'bundle.map' })
    const sources = mapSources(JSON.parse(bundle.map))
    const distMarker = '/' + name + '/dist/'
    const modules = sources.filter((path) => path.includes(distMarker))
      .map((path) => path.split(distMarker)[1].replace(/\.js$/, '')).sort()
    assert.deepEqual(modules, expected.toSorted())
    for (const optional of ['react-native-reanimated', 'react-native-worklets', 'react-native-gesture-handler', 'react-native-headless-ui-liquid-glass']) {
      assert.equal(sources.some((path) => path.includes('/' + optional + '/')), false, optional + ' was bundled')
    }
    console.log(platform + ' ' + identifier + ': ' + modules.join(', ') + ' (' + Buffer.byteLength(bundle.code) + ' bytes total)')
  }
} finally {
  rmSync(fixture, { recursive: true, force: true })
}
