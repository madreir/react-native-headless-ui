# Contributing

1. Give each feature its own `src/` module and typed subpath in `package.json`. Import sibling files directly. Keep animation and gesture dependencies local to the features using them. Prefer a React Native primitive for interactions it already handles.
2. Keep default styles structural. Let the app choose fonts, colors, icons and spacing. Expose relevant part styles, render functions, controlled state and accessible labels. Send committed gesture changes to React and keep per-frame updates on the UI thread.
3. Add a catalog entry in [examples/catalog.json](examples/catalog.json), a standalone exported function in [examples/recipes.tsx](examples/recipes.tsx) and a runnable demo in [example/src/studio](example/src/studio). Keep imports public. Register the icon and the preview, and update [the integration guide](docs/public/api.md) for new contracts.
4. If the component also has a standalone hook, set `hook` to its public name in the catalog and add a `FeatureHookRecipe` example using native host views. Run `npm run catalog`. Commit `docs/public/components.md` and `docs/public/llms.txt`. The mobile JSON, MCP registry and shared search module are recreated during `npm run build`.
5. Exercise the public behavior through [native tests](tests/native/) and [device flows](tests/mobile/flows). Cover disabled, empty, controlled and accessible behavior where relevant. Include a regression for each bug.
6. Run `npm run typecheck`, `npm test`, `npm run test:bundle`, `npm run test:consumer` and `npm run docs:build`. Use `npm run test:minimum` to install the oldest supported peers in a temporary project and compile every recipe. See the [mobile guide](example/README.md) for simulator and emulator commands.

For changes to public imports, native peers or Babel features, use `npm run test:consumer -- --metro` and `npm run test:minimum -- --metro`. Each command runs the consumer checks and also installs the matching React Native Metro config and Babel preset inside the temporary project. It bundles the TSX files for iOS and Android before and after the animation dependencies are installed, then compiles the result to optimized Hermes bytecode. This complements `test:bundle`, which inspects individual imports and their dependency graphs.

For a complete check of the registry, `npm run test:bundle -- --matrix` also builds each public entry separately on iOS and Android. The test compares the actual modules and optional dependencies in Metro’s source maps with the catalog. The last column of each `matrix` line is the total minified JavaScript size in bytes.

Every starter must render and unmount in [the native recipe suite](tests/native/recipes.test.tsx). If you add a custom view example, give its exported function a name ending in `HookRecipe` and exercise a user action in [the interaction suite](tests/native/custom-recipes.test.tsx). Query the pressable by role when checking its accessibility state. Its text child can have a different state.

After a build, `node --test tests/scale.mjs` exercises large datasets, a 400-year calendar cycle, multiple time zones and four concurrent MCP clients. See the [validation report](reports/mobile-validation.md) for what the device and bundle tests measure.

The core package targets React Native for iOS and Android. [Liquid Glass](packages/liquid-glass/) owns the Fabric specification and UIKit implementation. [MCP](packages/mcp/) is a separate Node process. The existing documentation playground consumes a subset of the public API through React Native Web.

## Reference site

Run `npm run catalog` before updating the reference. Add Russian summaries in [components.ru.md](docs/public/components.ru.md) and localized usage tips in [translations.mjs](docs/guide/translations.mjs). The guide takes TSX, declarations, part names and dependency ranges from the generated MCP registry. Edit the sources in `docs/guide/`. The page files under `docs/guide/src/content/docs/` are regenerated.

Run `npm run docs:pages` for the integrated site. The reference build uses Node.js 22.23.4 or later. On older versions the build script uses a project-local npm execution of Node 22.24.0. Preview the resulting `docs/guide/dist/` at `/react-native-headless-ui/` to match GitHub Pages. Use `npm run docs:build` for the Vite playground alone.
