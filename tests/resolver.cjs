const native = require('@react-native/jest-preset/jest/resolver')
const reanimated = require('react-native-reanimated/jest/resolver')

module.exports = (request, options) => reanimated(request, {
  ...options,
  defaultResolver: (path, opts) => native(path, { ...opts, defaultResolver: options.defaultResolver }),
})
