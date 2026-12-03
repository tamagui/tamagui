import { describe, expect, test } from 'bun:test'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

import { createTamagui } from '@tamagui/web'
import { defaultConfig, themes, tokens } from '../src/v5'
import {
  defaultConfig as subtleDefaultConfig,
  themes as subtleThemes,
} from '../src/v5-subtle'
import { defaultConfig as v6DefaultConfig } from '../src/v6'
import { toV6Themes } from '../src/v6-themes'

const skinsDir = join(import.meta.dir, '../../../ui/tamagui/src/components')

// the token names the shared component skins set for one style prop
const skinTokenNames = (prop: string) => {
  const names = new Set<string>()
  for (const file of readdirSync(skinsDir).filter((name) => name.endsWith('.tsx'))) {
    const source = readFileSync(join(skinsDir, file), 'utf8')
    for (const [, name] of source.matchAll(
      new RegExp(`\\b${prop}: (?:isWeb \\? )?'([^']+)'`, 'g')
    )) {
      names.add(name)
    }
  }
  return [...names]
}

const unresolved = (scale: Record<string, any>, names: string[]) =>
  names.filter((name) => typeof scale[name]?.val !== 'number')

describe('v5 compatibility config', () => {
  test('preserves the v5 size and space scales beside the v6 default', () => {
    expect(tokens.size['4']).toBe(44)
    expect(tokens.space['4']).toBe(18)
    expect(tokens.size['0-5']).toBe(4)
    expect(tokens.space['0-5']).toBe(1)
    expect(v6DefaultConfig.tokens.size['4']).toBe(16)
    expect(v6DefaultConfig.tokens.space['4']).toBe(16)
  })

  test('preserves the generated 12-step themes and surface names', () => {
    expect(themes.light.color12).toBeTruthy()
    expect(themes.light_surface1).toBeTruthy()
    expect(themes.dark_blue_surface2).toBeTruthy()
    expect(themes.light_Button).toBeTruthy()
    expect(subtleThemes.light_blue.color1).not.toBe(themes.light_blue.color1)
  })

  test('creates normal and subtle Tamagui configs', () => {
    const normal = createTamagui(defaultConfig)
    const subtle = createTamagui({ ...subtleDefaultConfig, themes: subtleThemes })

    expect(normal.tokensParsed.size['4'].val).toBe(44)
    expect(normal.tokensParsed.space['4'].val).toBe(18)
    expect(normal.fontsParsed.body.size['1'].val).toBe(12)
    expect(normal.fontsParsed.body.size['4'].val).toBe(15)
    expect(normal.fontsParsed.body.size['4'].needsPx).toBe(true)
    expect(normal.fontsParsed.heading.lineHeight['4'].val).toBe(22)
    expect(subtle.themes.light_blue.color9.val).toBeTruthy()
    expect(subtle.themes.light_blue.color9.val).not.toBe(
      normal.themes.light_blue.color9.val
    )
  })

  test('can adopt the v3 theme-key grammar without changing v5 values', () => {
    const converted = toV6Themes({ light: themes.light, light_alias: themes.light })

    expect(converted.light['background-hover']).toBe(themes.light.backgroundHover)
    expect(converted.light['border-color']).toBe(themes.light.borderColor)
    // the ramp keeps its v5 step numbers and values; only the spelling moves
    expect(converted.light['color-11']).toBe(themes.light.color11)
    expect(converted.light).not.toHaveProperty('backgroundHover')
    expect(converted.light).not.toHaveProperty('color11')
    expect(converted.light['color-12']).toBe(themes.light.color12)
    expect(converted.light_alias).toBe(converted.light)
  })
})

describe('token names the shared component skins use', () => {
  const radius = skinTokenNames('borderRadius')
  const fontSize = skinTokenNames('fontSize')
  const lineHeight = skinTokenNames('lineHeight')
  const named = (names: string[]) => names.filter((name) => !/^\d+$/.test(name))

  test('are read from the skins', () => {
    expect(radius).toContain('md')
    expect(fontSize).toContain('sm')
    expect(lineHeight).toContain('sm')
  })

  // Android's text input throws on a radius or font size string no token resolved
  test.each([
    ['v5', defaultConfig],
    ['v6', v6DefaultConfig],
  ] as const)('resolve to numbers in the %s config', (_, config) => {
    const created = createTamagui(config as any)
    const { body, heading } = created.fontsParsed as Record<string, any>

    expect({
      radius: unresolved(created.tokensParsed.radius, radius),
      bodySize: unresolved(body.size, fontSize),
      bodyLineHeight: unresolved(body.lineHeight, lineHeight),
      headingSize: unresolved(heading.size, fontSize),
      headingLineHeight: unresolved(heading.lineHeight, lineHeight),
    }).toEqual({
      radius: [],
      bodySize: [],
      bodyLineHeight: [],
      headingSize: [],
      headingLineHeight: [],
    })
  })

  test('take their v6 values in the v5 config', () => {
    const values = (config: any) => {
      const created = createTamagui(config)
      const { body } = created.fontsParsed as Record<string, any>
      const pick = (scale: Record<string, any>, names: string[]) =>
        Object.fromEntries(names.map((name) => [name, scale[name]?.val]))
      return {
        radius: pick(created.tokensParsed.radius, named(radius)),
        fontSize: pick(body.size, named(fontSize)),
        lineHeight: pick(body.lineHeight, named(lineHeight)),
      }
    }

    expect(values(defaultConfig)).toEqual(values(v6DefaultConfig))
  })
})
