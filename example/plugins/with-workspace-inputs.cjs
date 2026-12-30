const { withAppBuildGradle } = require('expo/config-plugins')

// React Native tracks JS/TS below example/. The demo also bundles workspace
// packages and JSON files, so Gradle needs these inputs for release builds.
const begin = '// @generated begin headless-workspace-inputs'
const end = '// @generated end headless-workspace-inputs'
const inputs = [
  begin,
  'tasks.configureEach { task ->',
  '    if (task.name.startsWith("createBundle") && task.name.endsWith("JsAndAssets")) {',
  '        def workspace = rootDir.parentFile.parentFile',
  '        task.inputs.files(fileTree(new File(workspace, "dist")) { include "*.js", "internal/**/*.js" })',
  '        task.inputs.files(fileTree(new File(workspace, "packages/liquid-glass/src")) { include "**/*.ts", "**/*.tsx" })',
  '        task.inputs.files(fileTree(new File(workspace, "examples")) { include "*.ts", "*.tsx", "*.json" })',
  '        task.inputs.file(new File(workspace, "example/src/recipes.generated.json"))',
  '    }',
  '}',
  end,
].join('\n')

module.exports = (config) => withAppBuildGradle(config, (project) => {
  const file = project.modResults
  const existing = new RegExp(begin + '[\\s\\S]*?' + end)
  file.contents = existing.test(file.contents)
    ? file.contents.replace(existing, inputs)
    : file.contents.trimEnd() + '\n\n' + inputs + '\n'
  return project
})
