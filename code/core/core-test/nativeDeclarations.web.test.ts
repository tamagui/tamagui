import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { test } from 'vitest'

const require = createRequire(import.meta.url)
const compiler = join(dirname(require.resolve('typescript/package.json')), 'lib/tsc.js')

test('published core types work without DOM or Node globals', () => {
  const fixture = require.resolve('./no-dom/tsconfig.json')
  execFileSync(process.execPath, [compiler, '--project', fixture, '--pretty', 'false'], {
    stdio: 'inherit',
  })
})
