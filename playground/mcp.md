# Using React Native Headless UI with an MCP client

The server runs in Node over stdio. It can help an agent find a component, read the current declarations, get a starter example and check named imports. Keep your app’s presentation code in your project.

## Setup

With Node.js 22.13 or later, add this configuration to your MCP client. The first run uses `npx` to fetch the [server from npm](https://www.npmjs.com/package/@madreir/react-native-headless-ui-mcp). Match the server version to the core library version in your app.

```json
{
  "mcpServers": {
    "headless-ui": {
      "command": "npx",
      "args": ["-y", "@madreir/react-native-headless-ui-mcp@2.0.0"]
    }
  }
}
```

For clients using TOML, use the same command and arguments.

```toml
[mcp_servers.headless-ui]
command = "npx"
args = ["-y", "@madreir/react-native-headless-ui-mcp@2.0.0"]
```

To keep a local installation, run this command in a separate tools directory.

```sh
npm install @madreir/react-native-headless-ui-mcp
```

Set the client command to the absolute path of `node_modules/.bin/headless-ui-mcp` and leave the arguments empty. The server waits for JSON-RPC on stdin. [Configuration guide](https://madreir.github.io/react-native-headless-ui/mcp/)

## Get a TSX example

In your editor, ask the connected server for `useCombobox` via `get_component`. The response includes a complete example using native views. Ask for `Combobox` to get the component version. Use `get_setup` to check which dependencies to add to your app.

## Example request

> Find an accessible control for entering a six-digit verification code in React Native. Avoid additional animation dependencies. Get the example and types, then check the imports. Use my app's existing typography and colors.

1. Call `search_components` with `{"query":"otp","coreOnly":true}`. Russian keywords such as `одноразовый код` also work.
2. Read `get_component` with `{"name":"OtpInput"}`. It returns the public path and exports, related declarations, a standalone TSX function and guidance. Set `includeTypes` or `includeExample` to `false` to shorten the response. The `demoUrl` field contains a link such as `headless-ui-demo://component/otp-input` for the installed iOS or Android demo.
3. Call `get_setup` with `{"names":["OtpInput","OtpSlotState"]}` to obtain the imports and peer requirements for this app.
4. Call `validate_imports` with the symbols you intend to use.

```json
{
  "imports": [
    {
      "path": "@madreir/react-native-headless-ui/otp-input",
      "symbols": ["OtpInput"],
      "types": ["OtpSlotState"]
    }
  ]
}
```

The validator checks case-sensitive names against the built registry. Use `symbols` for runtime imports and `types` for named type declarations. It cannot verify the props in your application or install anything. Run TypeScript and try the example on a device.

Use `list_components` to browse all entries or filter by `group`, `coreOnly` and `limit`. The catalog is also available as JSON resources at `headless-ui://catalog/` and `headless-ui://components/<subpath>`. The server reads only its bundled registry. It does not read your project or write files.

## Request an example with your own native views

When `get_component` returns a `hook` name, request it to see the same behavior with custom host components. For example, `{"name":"DataTable"}` shows the table component. `{"name":"useDataTable"}` shows a React Native `FlatList` wired to the sorting and selection logic. The [hook guide](api.md#custom-native-views) lists all 20 alternatives.

Open `demoUrl` on a device with the demo installed to interact with the live preview. The `exampleUrl` field opens the exact source snippet on the Code or Hook tab. For `useDataTable` these are `headless-ui-demo://component/data-table` and `headless-ui-demo://hook/data-table`. Set `includeExample` to `false` to omit both the snippet and its code link.

## Troubleshooting

- If the editor cannot start the server, check that it can find `npx` and that Node.js is at least 22.13.
- If the client fails to parse stdout, run the installed `headless-ui-mcp` binary directly and keep logs on stderr.
- If an import is missing, compare the installed versions of the library and server and check the `@madreir` prefix. Restart the server after updating it.

See the [component recipes](components.md) and [native setup](api.md#setup).
