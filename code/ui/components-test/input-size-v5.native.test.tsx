import { defaultConfig as v5Config, defaultSizing } from '@tamagui/config/v5'
import { TamaguiProvider, createTamagui } from '@tamagui/core'
import type { ReactNode } from 'react'
import TestRenderer, { act } from 'react-test-renderer'
import { Button, Input, TextArea } from 'tamagui'
import { describe, expect, test } from 'vitest'

const config = createTamagui(v5Config)

const sizes = ['xs', 'sm', 'md', 'lg', 'xl'] as const

function flattenStyle(style: unknown): Record<string, unknown> {
  if (Array.isArray(style)) {
    return Object.assign({}, ...style.map(flattenStyle))
  }
  return (style as Record<string, unknown>) || {}
}

async function render(children: ReactNode) {
  let rendered: TestRenderer.ReactTestRenderer | null = null

  await act(async () => {
    rendered = TestRenderer.create(
      <TamaguiProvider config={config} defaultTheme="light">
        {children}
      </TamaguiProvider>
    )
  })

  return rendered!.root
}

async function renderHostStyle(Component: typeof Input | typeof TextArea, size?: string) {
  const root = await render(<Component accessibilityLabel="Field" size={size as any} />)
  const host = root.find(
    (node) => typeof node.type === 'string' && node.props.accessibilityLabel === 'Field'
  )
  return flattenStyle(host.props.style)
}

// Android's text input view manager throws on a string radius or font size
describe.each([
  ['Input', Input],
  ['TextArea', TextArea],
] as const)('%s sizes under the v5 config on native', (_, Component) => {
  test.each([undefined, ...sizes])('size %s resolves to numbers', async (size) => {
    const style = await renderHostStyle(Component, size)

    expect({
      radius: typeof style.borderTopLeftRadius,
      fontSize: typeof style.fontSize,
      paddingBlock: typeof style.paddingTop,
      paddingInline: typeof style.paddingStart,
    }).toEqual({
      radius: 'number',
      fontSize: 'number',
      paddingBlock: 'number',
      paddingInline: 'number',
    })
  })

  test('md gets the radius and font size it has under v6', async () => {
    const style = await renderHostStyle(Component)

    expect({
      radius: style.borderTopLeftRadius,
      fontSize: style.fontSize,
    }).toEqual({ radius: 6, fontSize: 14 })
  })
})

// the named keys share the rung names, so Button must keep reading its v5 rung
test.each(sizes)('Button %s keeps its v5 rung radius and font size', async (size) => {
  const root = await render(<Button size={size}>Save</Button>)
  const button = root.find(
    (node) => typeof node.type === 'string' && node.props.role === 'button'
  )
  const text = root.find(
    (node) => typeof node.type === 'string' && node.props.children === 'Save'
  )
  const rung = defaultSizing.sizes[size]
  const font = config.fontsParsed[config.defaultFontToken] as any

  expect({
    radius: flattenStyle(button.props.style).borderTopLeftRadius,
    fontSize: flattenStyle(text.props.style).fontSize,
  }).toEqual({
    radius: config.tokensParsed.radius[rung.radius].val,
    fontSize: font.size[rung.controlFontSize].val,
  })
})
