import { fileURLToPath } from 'node:url'
import ts from 'typescript'

// Resolve inherited and re-exported props from the same declarations used by
// installed applications. Omit the hundreds of common React Native attributes.
export function readProperties(items) {
  const dist = fileURLToPath(new URL('../../dist/', import.meta.url))
  const path = item => dist + item.typeModules[0] + '.d.ts'
  const program = ts.createProgram(items.map(path), {
    target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler, strict: true, skipLibCheck: true,
    types: ['react'], noEmit: true,
  })
  const checker = program.getTypeChecker()
  const names = new Map()
  for (const item of items) {
    const file = program.getSourceFile(path(item))
    const entry = checker.getExportsOfModule(checker.getSymbolAtLocation(file))
      .find(symbol => symbol.name === item.name)
    if (!entry) throw new Error('Public API missing ' + item.name)
    const call = checker.getTypeOfSymbolAtLocation(entry, file).getCallSignatures()[0]
    const first = call?.parameters[0]
    const props = []
    if (first) {
      const type = checker.getNonNullableType(checker.getTypeOfSymbolAtLocation(first, file))
      for (const prop of type.getProperties()) {
        const declaration = prop.declarations?.find(d => d.getSourceFile().fileName.startsWith(dist))
        if (!declaration) continue
        const optional = Boolean(prop.flags & ts.SymbolFlags.Optional)
        const field = checker.getTypeOfSymbolAtLocation(prop, call.declaration || file)
        let signature = checker.typeToString(field, call.declaration || file,
          ts.TypeFormatFlags.NoTruncation | ts.TypeFormatFlags.UseAliasDefinedOutsideCurrentScope)
        if (optional) signature = signature.replace(/ \| undefined$/, '')
        if (signature.length > 200 && declaration.type) signature = declaration.type.getText()
        props.push({ name: prop.name, optional, signature: signature.replace(/\s+/g, ' ') })
      }
    }
    names.set(item.id, props)
  }
  return names
}

const escape = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

export function propertyTable(props, t) {
  if (!props.length) return ''
  return [
    '<div class="api-table">',
    '<table><thead><tr><th>' + t('Property', 'Свойство', 'Eigenschaft') + '</th><th>' + t('Type', 'Тип', 'Typ') + '</th></tr></thead><tbody>',
    ...props.map(({ name, optional, signature }) =>
      '<tr><td><code>' + escape(name) + (optional ? '?' : '') + '</code></td><td><code>' + escape(signature) + '</code></td></tr>'),
    '</tbody></table>',
    '</div>',
  ].join('\n')
}
