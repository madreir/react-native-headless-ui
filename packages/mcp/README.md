# React Native Headless UI MCP

A read-only MCP server for React Native developers. It runs locally on stdio and reads the registry included in this package. The registry comes from the core package’s compiled exports, declarations and tested TSX examples. No account, token or project scan is required.

## Connect a client

Download the MCP archive from [GitHub Releases](https://github.com/madreir/react-native-headless-ui/releases/tag/v2.0.0-rc.1), install it in a tools directory and point your client at the absolute path to `node_modules/.bin/headless-ui-mcp`. For a registry installation use `npx -y react-native-headless-ui-mcp@2.0.0-rc.1`. [Configuration guide](https://madreir.github.io/react-native-headless-ui/mcp/)

## Run from the checkout

Use Node.js 22.13 or a later 22.x release. From the repository root, run `npm ci` and `npm run build`. Point an MCP client at the server’s absolute path. Use the actual path of your checkout.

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

Clients using TOML can use the equivalent entry.

```toml
[mcp_servers.headless-ui]
command = "node"
args = ["/absolute/path/react-native-headless-ui/packages/mcp/src/server.mjs"]
```

The server waits for JSON-RPC on stdin. When testing it with npm, use `npm run --silent mcp` so npm banners stay off stdout. From the root, `node --test tests/mcp.test.mjs` exercises a real client connection after the build.

## Install from a local archive

Build with `npm pack --workspace packages/mcp` at the repository root. In a separate Node project, install the resulting `react-native-headless-ui-mcp-2.0.0-rc.1.tgz` and use the absolute path to `node_modules/.bin/headless-ui-mcp` as the MCP command. A packed server contains a fixed copy of the registry. Rebuild and restart it after changing library APIs.

## Ask the server

| Tool | Example arguments | Result |
| --- | --- | --- |
| `list_components` | `{"group":"Inputs","coreOnly":true}` | Available groups, total count and matching public paths |
| `search_components` | `{"query":"одноразовый код","limit":3}` | Ranked matches for names, exports or English and Russian keywords |
| `get_component` | `{"name":"DialogClose"}` | Public symbols, declarations, related types, guidance and a copyable example |
| `get_setup` | `{"names":["Dialog","DialogClose","DialogProps","RangeSlider"]}` | Combined imports, peer ranges and setup steps |
| `validate_imports` | `{"imports":[{"path":"react-native-headless-ui/dialog","symbols":["Dialog"],"types":["DialogProps"]}]}` | Per-path diagnostics and suggested paths |

Set `includeTypes` or `includeExample` to `false` for a shorter `get_component` response. `coreOnly` selects paths that need just React and React Native. Pass names with their exact case to `validate_imports`. Its `types` field checks named type declarations, while `symbols` checks runtime exports. It does not parse a source file or evaluate JavaScript.

Read the full index at `headless-ui://catalog/`, or one resource at `headless-ui://components/checkbox`. Use the component’s subpath, including any nested segments. Results are available as both structured data and JSON text.

Each detail includes a `demoUrl` for the installed React Native demo. When a `hook` field is present, pass that name to `get_component` to retrieve an alternative TSX example with your own host views. For example, `{"name":"useDataTable"}` shows a virtualized React Native list with row selection. Open the returned `exampleUrl` to view or copy that exact code on a device.

The server supplies code for review. It never writes application files, installs packages, executes submitted examples or starts a network listener. Keep it in the Node tooling environment, outside the mobile dependency graph.
