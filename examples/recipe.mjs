// A minimal consumer of the same stdio server an editor uses.
// Only this client, with an explicit --out argument, can create a file.
import { existsSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { Client } from '@modelcontextprotocol/client'
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio'

const usage = [
  'node examples/recipe.mjs --search "sort rows" [--core-only]',
  'node examples/recipe.mjs <component or hook> [--out file.tsx]',
].join('\n')

async function main() {
  const { positionals, values } = parseArgs({
    options: {
      search: { type: 'string' }, 'core-only': { type: 'boolean' },
      out: { type: 'string' }, help: { type: 'boolean' },
    },
    allowPositionals: true,
  })
  if (values.help) return console.log(usage)
  const searching = values.search !== undefined
  if (searching && (positionals.length || values.out !== undefined)) throw new Error(usage)
  if (!searching && (positionals.length !== 1 || values['core-only'])) throw new Error(usage)
  const server = new URL('../packages/mcp/src/server.mjs', import.meta.url)
  if (!existsSync(new URL('../registry.json', server))) throw new Error('Run npm run build in the repository root first.')

  const client = new Client({ name: 'recipe-example', version: '1.0.0' })
  try {
    await client.connect(new StdioClientTransport({ command: process.execPath, args: [fileURLToPath(server)] }))
    const result = await client.callTool(searching
      ? { name: 'search_components', arguments: { query: values.search, coreOnly: !!values['core-only'] } }
      : { name: 'get_component', arguments: { name: positionals[0], includeTypes: false } })
    if (result.isError) throw new Error(result.content[0]?.text ?? 'Unable to read the catalog')
    const data = result.structuredContent
    if (searching) {
      if (!data.items.length) return console.log('No matches')
      for (const { name, hook, summary } of data.items) {
        console.log([name, hook].filter(Boolean).join(' / ') + '    ' + summary)
      }
      return
    }
    const source = data.example + '\n'
    if (values.out === undefined) return process.stdout.write(source)
    writeFileSync(values.out, source, { flag: 'wx' })
    console.log('Created ' + values.out)
    if (data.peers.length) console.log('Requires ' + data.peers.join(', '))
  } finally {
    await client.close()
  }
}

main().catch((error) => {
  console.error(error.code === 'EEXIST' ? 'File already exists. Choose a new output path.' : error.message)
  process.exitCode = 1
})
