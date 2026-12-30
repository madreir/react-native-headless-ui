import { fileURLToPath } from 'node:url'
import { transformAsync } from '@babel/core'
import { defineConfig } from 'vite'

const root = fileURLToPath(new URL('.', import.meta.url))
const webExtensions = ['.web.mjs', '.web.js', '.web.ts', '.web.jsx', '.web.tsx', '.mjs', '.js', '.ts', '.jsx', '.tsx', '.json']
const libraryDist = fileURLToPath(new URL('../dist/', import.meta.url))

export default defineConfig({
  root,
  base: './',
  esbuild: { jsx: 'automatic' },
  resolve: { extensions: webExtensions, alias: [{ find: /^react-native$/, replacement: 'react-native-web' }] },
  define: { __DEV__: 'false' },
  optimizeDeps: {
    esbuildOptions: { resolveExtensions: webExtensions },
    exclude: ['@madreir/react-native-headless-ui'],
    include: ['react', 'react-dom/client', 'react-native-web', 'react-native-reanimated', 'react-native-gesture-handler'],
  },
  plugins: [{
    name: 'library-worklets',
    enforce: 'pre',
    async transform(code, id) {
      if (!id.startsWith(libraryDist) || !id.endsWith('.js') || !code.includes("'worklet'")) return
      const result = await transformAsync(code, {
        filename: id, babelrc: false, configFile: false, sourceMaps: true,
        plugins: ['react-native-worklets/plugin'],
      })
      return result?.code ? { code: result.code, map: result.map } : undefined
    },
  }],
})
