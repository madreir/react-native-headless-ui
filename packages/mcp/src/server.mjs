#!/usr/bin/env node
import { McpServer } from '@modelcontextprotocol/server'
import { serveStdio } from '@modelcontextprotocol/server/stdio'
import { z } from 'zod'
import { detail, findEntry, groups, matches, registry, setup, validateImports } from './catalog.mjs'

const annotations = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false }
const key = z.string().trim().min(1).max(128)
const filters = {
  group: z.enum(groups).optional(),
  coreOnly: z.boolean().optional().describe('Only features requiring React and React Native.'),
  limit: z.number().int().min(1).max(100).optional(),
}
const answer = (value) => ({
  content: [{ type: 'text', text: JSON.stringify(value, null, 2) }],
  structuredContent: value,
})
const unknown = (name) => ({
  isError: true,
  content: [{ type: 'text', text: 'Unknown component ' + JSON.stringify(name) + '. Use search_components or list_components.' }],
})

function createServer() {
  const server = new McpServer({ name: 'react-native-headless-ui-mcp', version: registry.version })
  function tool(name, description, schema, run) {
    server.registerTool(name, { description, annotations, inputSchema: z.strictObject(schema) }, run)
  }
  tool('list_components', 'Browse public React Native Headless UI subpaths by group and native dependencies.',
    filters, (input) => answer({ groups, ...matches(input) }))
  tool('search_components', 'Find features by name, export or task in English or Russian.',
    { ...filters, query: key }, (input) => answer(matches({ limit: 10, ...input })))
  tool('get_component', 'Read usage, parts, exports, types and a standalone RN example. Open demoUrl for the live preview or exampleUrl for the same code in the demo.',
    { name: key.describe('Component, subpath or export. Use the returned hook name to request its headless example.'),
      includeTypes: z.boolean().optional(), includeExample: z.boolean().optional() }, (input) => {
      const item = findEntry(input.name)
      return item ? answer(detail(item, input)) : unknown(input.name)
    })
  tool('get_setup', 'Collect import paths, peer versions and native setup instructions for selected components.',
    { names: z.array(key).min(1).max(128) }, ({ names }) => {
      const found = names.map(findEntry)
      const missing = found.indexOf(undefined)
      return missing >= 0 ? unknown(names[missing]) : answer(setup(found, names))
    })
  tool('validate_imports', 'Check exact import paths, runtime exports (symbols) and type-only declarations (types).',
    { imports: z.array(z.strictObject({
      path: key, symbols: z.array(key).max(64).optional(), types: z.array(key).max(64).optional(),
    }).refine((item) => item.symbols?.length || item.types?.length, 'Provide at least one runtime symbol or type.')).min(1).max(128) },
    ({ imports }) => answer(validateImports(imports)))

  function resource(name, path, description, load) {
    const mimeType = 'application/json'
    server.registerResource(name, 'headless-ui://' + path, { description, mimeType }, (uri) => ({
      contents: [{ uri: uri.href, mimeType, text: JSON.stringify(load(), null, 2) }],
    }))
  }
  resource('catalog', 'catalog/', 'All React Native Headless UI public subpaths', () => matches({}))
  for (const item of registry.items) {
    resource(item.name, 'components/' + item.id, item.summary, () => detail(item))
  }
  return server
}

serveStdio(createServer)
