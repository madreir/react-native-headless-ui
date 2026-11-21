# Headless UI Demo

The Expo app exercises every core entry point on iOS and Android. The Liquid Glass screen is available on iOS and needs a native development build.

From the repository root

```sh
npm ci
npm run demo:ios
npm run demo:android
```

Choose the command for your simulator or emulator. The first run generates the native project in `example/`. Use `npm run demo:start` to restart Metro after installing the build. Use a development build for this demo. The app uses its own native dependencies and iOS includes the Liquid Glass component.

The examples shared with React Native Web are in `examples/showcase.tsx`. `example/src/ExtraDemos.tsx` covers the remaining motion primitives and sheet content. `example/src/GlassDemo.tsx` exercises the optional native package.
