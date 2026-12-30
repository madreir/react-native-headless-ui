# Using React Native Headless UI with an MCP client

The server runs in Node over stdio. It can help an agent find a component, read the current declarations, get a starter example and check named imports. Keep your app’s presentation code in your project.

## Setup

[Download the MCP archive](https://github.com/madreir/react-native-headless-ui/releases/tag/v2.0.0-rc.1) for a standalone installation. For a registry installation use `npx -y react-native-headless-ui-mcp@2.0.0-rc.1`. The [MCP guide](https://madreir.github.io/react-native-headless-ui/mcp/) includes a complete JSON configuration.

### Build from source

Use Node.js 22.13 or a later 22.x version. From the source checkout, install dependencies and compile the local registry.

```sh
npm ci
npm run build
```

In a client using JSON configuration, add this entry and replace the example path with the absolute path of your checkout.

```json
{
  "mcpServers": {
    "headless-ui": {
      "command": "node",
      "args": ["/absolute/path/react-native-headless-ui/packages/mcp/src/server.mjs"]
    }
  }
}
```

For clients using TOML, use the same command and arguments.

```toml
[mcp_servers.headless-ui]
command = "node"
args = ["/absolute/path/react-native-headless-ui/packages/mcp/src/server.mjs"]
```

To install a standalone copy, run `npm pack --workspace packages/mcp` and install the generated archive in a Node tools directory. Point your client at the installed `node_modules/.bin/headless-ui-mcp` executable. Restart the server after rebuilding or updating the archive.

## Try it in a terminal

After building the repository, run the [Node client](https://github.com/madreir/react-native-headless-ui/blob/v2.0.0-rc.1/examples/recipe.mjs) to search the local catalog and get a TSX file. It starts the MCP server over stdio and closes it after one request.

```sh
node examples/recipe.mjs --search "поиск по списку" --core-only
node examples/recipe.mjs useCombobox
node examples/recipe.mjs useCombobox --out CitySearch.tsx
```

The first command lists matches that need only React and React Native. The second prints the example using native views. The last creates `CitySearch.tsx` in your current directory. Use `Combobox` instead of `useCombobox` for the component example. A full subpath such as `react-native-headless-ui/combobox` also works.

The client creates a file only with `--out`. The parent directory must exist and existing files are left untouched. Install the library in the destination app and add any extra peers listed by the command. Change the data, layout and labels in the copy to fit your app.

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
      "path": "react-native-headless-ui/otp-input",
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

- If the registry is missing, run `npm run build` at the repository root. The command rebuilds both the MCP data and the mobile code examples.
- If the client fails to parse stdout, invoke the Node executable directly. The repository shortcut is `npm run --silent mcp`.
- If an import is missing, check that your application and MCP server use archives from the same checkout. The older public npm package has a different API.
- Verify transport and resource discovery from the repository root with `node --test tests/mcp.test.mjs`. Check the packed server with `npm run test:consumer`.

See the [component recipes](components.md) and [native setup](api.md#setup).
