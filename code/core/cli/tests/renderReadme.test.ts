import { stripVTControlCharacters } from 'node:util'

import { describe, expect, it } from 'vitest'
import { renderPackageReadme } from '../src/renderReadme'

describe('renderPackageReadme', () => {
  it('renders generated package instructions for the terminal', () => {
    const readme = [
      '# Power Icons',
      '',
      'Use **this package** with a [guide](https://example.com).',
      '',
      '- Install the font',
      '',
      '```tsx',
      'import { Star } from "power-icons"',
      '```',
      '',
    ].join('\n')
    const terminalOutput = renderPackageReadme(readme)
    const output = stripVTControlCharacters(terminalOutput)

    expect(output).toContain('Power Icons')
    expect(output).toContain('Use this package')
    expect(terminalOutput).toContain('https://example.com')
    expect(output).toContain('Install the font')
    expect(output).toContain('import { Star } from "power-icons"')
  })
})
