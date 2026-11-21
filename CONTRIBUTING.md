# Contributing

- Add a feature in its own `src/` module and expose its path in `package.json`. Import sibling modules directly and keep native dependencies local to features that use them.
- Prefer a React Native primitive where it covers the interaction. Use shared values for frame-by-frame gesture updates and send only committed state to React.
- Keep default styles structural. Expose part styles, render functions, and controlled state where apps need to customize them.
- Update the public API reference and demo when introducing a public behavior. Use `Soon` for planned exports.
- Run `npm run typecheck`, `npm test`, `npm run test:bundle`, and `npm run docs:build`.

The core `src/` directory is platform-independent React Native. `packages/liquid-glass/` owns the Fabric specification and UIKit implementation. `docs/` consumes public entry points through React Native Web.
