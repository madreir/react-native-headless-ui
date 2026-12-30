const preset = require('@react-native/jest-preset/jest-preset')

module.exports = {
  ...preset,
  rootDir: '..',
  resolver: require.resolve('./resolver.cjs'),
  roots: ['<rootDir>/tests/native'],
  testMatch: ['**/*.test.tsx'],
  transform: {
    ...preset.transform,
    '^.+\\.(js|ts|tsx)$': ['babel-jest', {
      presets: ['module:@react-native/babel-preset'],
      plugins: ['react-native-worklets/plugin'],
    }],
  },
  transformIgnorePatterns: ['node_modules/(?!((jest-)?react-native|@react-native(-community)?|react-native-gesture-handler|react-native-reanimated|react-native-worklets)/)'],
  setupFiles: [...preset.setupFiles, 'react-native-gesture-handler/jestSetup.js'],
  moduleNameMapper: {
    ...preset.moduleNameMapper,
    // Match Metro's react-native entry. Precompiled CommonJS hides Gesture.Pan
    // from the Worklets Babel plugin and produces a false mixed-callback error.
    '^react-native-gesture-handler$': '<rootDir>/node_modules/react-native-gesture-handler/src/index',
    '^react-native-gesture-handler/jest-utils$': '<rootDir>/node_modules/react-native-gesture-handler/src/jestUtils/index',
    '^react-native-gesture-handler/ReanimatedSwipeable$': '<rootDir>/node_modules/react-native-gesture-handler/src/components/ReanimatedSwipeable',
    '^@madreir/react-native-headless-ui/reanimated/drawer$': '<rootDir>/dist/reanimated-drawer.js',
    '^@madreir/react-native-headless-ui/reanimated/motion$': '<rootDir>/dist/internal/reanimated-motion.js',
    '^@madreir/react-native-headless-ui/(.+)$': '<rootDir>/dist/$1.js',
  },
}
