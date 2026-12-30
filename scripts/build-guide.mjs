import { execFileSync } from 'node:child_process'

// Astro 7 requires a later Node 22 patch than the mobile workspace.
const [major, minor, patch] = process.versions.node.split('.').map(Number)
const supported = major > 22 || (major === 22 && (minor > 23 || (minor === 23 && patch >= 4)))
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm'
const prefix = supported ? [] : ['exec', '--yes', '--package=node@22.24.0', '--', 'npm']
for (const args of [['ci', '--no-fund', '--no-audit'], ['run', 'build']]) {
  execFileSync(npm, [...prefix, '--prefix', 'docs/guide', ...args], { stdio: 'inherit' })
}
