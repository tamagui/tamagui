import { resolveConfig } from 'vite'
import { expect, test, vi } from 'vitest'

import { tamaguiPlugin } from '../src/plugin'

const entryFields = vi.hoisted(() => ({ current: {} as Record<string, string> }))

// the plugin reads react-native-web's package.json through createRequire, so each
// case swaps in the entry fields its version publishes.
vi.mock('node:module', async (importOriginal) => {
  const actual = await importOriginal<typeof import('node:module')>()
  return {
    ...actual,
    createRequire: (from: string | URL) => {
      const original = actual.createRequire(from)
      const patched = (id: string) =>
        /react-native-web[\\/]package\.json$/.test(id)
          ? { ...entryFields.current }
          : original(id)
      return Object.assign(patched, original)
    },
  }
})

test.each([
  ['0.21, CJS and ESM', { main: 'dist/cjs/index.js', module: 'dist/index.js' }],
  ['0.22, ESM only', { main: 'dist/index.js' }],
])(
  "aliases react-native to react-native-web's ESM entry: %s",
  async (_version, fields) => {
    entryFields.current = fields

    const config = await resolveConfig(
      { configFile: false, logLevel: 'silent', plugins: [tamaguiPlugin()] },
      'build'
    )

    const alias = config.resolve.alias.find(({ find }) => find === 'react-native')
    expect(alias?.replacement.replace(/\\/g, '/')).toMatch(
      /\/react-native-web\/dist\/index\.js$/
    )
  }
)
