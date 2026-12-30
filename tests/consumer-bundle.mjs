// Copied into a temporary app by consumer.mjs. Resolve Metro, Babel and the
// component examples entirely inside the consumer project.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, resolve } from 'node:path'
import metro from 'metro'
import metroConfig from '@react-native/metro-config'

const mode = process.argv[2]
const { files } = JSON.parse(readFileSync('tsconfig.json', 'utf8'))
const full = mode === 'full'
const compiler = { darwin: 'osx-bin/hermesc', linux: 'linux64-bin/hermesc', win32: 'win64-bin/hermesc.exe' }[process.platform]
assert.ok(compiler, 'The consumer test requires a host with a React Native Hermes compiler')
const hermesc = ['hermes-compiler', 'react-native/sdks']
  .map((pkg) => resolve('node_modules', pkg, 'hermesc', compiler)).find(existsSync)
assert.ok(hermesc, 'Could not find the Hermes compiler in the temporary React Native app')
const examples = files.map((file) => 'recipes/' + basename(file))
const entry = resolve('index-' + mode + '.js')
writeFileSync(entry, examples.map((file) => "export * from './" + file + "'").join('\n'))
writeFileSync('babel.config.cjs', 'module.exports = ' + JSON.stringify({
  presets: ['module:@react-native/babel-preset'],
  plugins: full ? ['react-native-worklets/plugin'] : [],
}))

const config = metroConfig.mergeConfig(metroConfig.getDefaultConfig(process.cwd()), {
  projectRoot: process.cwd(),
  watchFolders: [process.cwd()],
  maxWorkers: 1,
  resolver: { useWatchman: false },
  reporter: { update() {} },
})
const sources = (map) => map.sources ?? map.sections.flatMap((part) => sources(part.map))

for (const platform of ['ios', 'android']) {
  // Like the native release scripts, hand unminified Metro output to the Hermes optimizer.
  const { map, code } = await metro.runBuild(config, {
    entry, platform, dev: false, minify: false, sourceMap: true, sourceMapUrl: 'bundle.map',
  })
  const modules = sources(JSON.parse(map)).map((file) => file.replaceAll('\\', '/'))
  for (const file of examples) assert.ok(modules.some((path) => path.endsWith(file)), file)
  const has = (dependency) => modules.some((file) => file.includes('/' + dependency + '/'))
  for (const dependency of ['react-native-gesture-handler', 'react-native-reanimated', 'react-native-worklets']) {
    assert.equal(has(dependency), full, dependency)
  }
  for (const dependency of ['@modelcontextprotocol', 'react-native-web', 'expo', 'react-native-svg', 'lucide-react-native']) {
    assert.equal(has(dependency), false, dependency)
  }
  const bundle = platform + '-' + mode + '.bundle'
  writeFileSync(bundle, code)
  execFileSync(hermesc, ['-O', '-emit-binary', '-out', bundle + '.hbc', bundle], {
    stdio: 'pipe', maxBuffer: 8 * 1024 * 1024,
  })
  const bytecode = readFileSync(bundle + '.hbc')
  assert.equal(bytecode.subarray(0, 8).toString('hex'), 'c61fbc03c103191f', 'Missing Hermes bytecode header')
  console.log(platform, mode, files.length, 'TSX files in isolated Metro bundle,', bytecode.length, 'Hermes bytes')
}
