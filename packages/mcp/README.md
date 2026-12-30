# React Native Headless UI MCP

A read-only MCP server for React Native developers. It runs locally on stdio and reads the registry included in this package. The registry comes from the core package’s compiled exports, declarations and tested TSX examples. No account, token or project scan is required.

## Connect a client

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

## Ask the server

| Tool | Example arguments | Result |
| --- | --- | --- |
| `list_components` | `{"group":"Inputs","coreOnly":true}` | Available groups, total count and matching public paths |
| `search_components` | `{"query":"одноразовый код","limit":3}` | Ranked matches for names, exports or English and Russian keywords |
| `get_component` | `{"name":"DialogClose"}` | Public symbols, declarations, related types, guidance and a copyable example |
| `get_setup` | `{"names":["Dialog","DialogClose","DialogProps","RangeSlider"]}` | Combined imports, peer ranges and setup steps |
| `validate_imports` | `{"imports":[{"path":"@madreir/react-native-headless-ui/dialog","symbols":["Dialog"],"types":["DialogProps"]}]}` | Per-path diagnostics and suggested paths |

Set `includeTypes` or `includeExample` to `false` for a shorter `get_component` response. `coreOnly` selects paths that need just React and React Native. Pass names with their exact case to `validate_imports`. Its `types` field checks named type declarations, while `symbols` checks runtime exports. It does not parse a source file or evaluate JavaScript.

Read the full index at `headless-ui://catalog/`, or one resource at `headless-ui://components/checkbox`. Use the component’s subpath, including any nested segments. Results are available as both structured data and JSON text.

Each detail includes a `demoUrl` for the installed React Native demo. When a `hook` field is present, pass that name to `get_component` to retrieve an alternative TSX example with your own host views. For example, `{"name":"useDataTable"}` shows a virtualized React Native list with row selection. Open the returned `exampleUrl` to view or copy that exact code on a device.

The server supplies code for review. It never writes application files, installs packages, executes submitted examples or starts a network listener. Keep it in the Node tooling environment, outside the mobile dependency graph.
