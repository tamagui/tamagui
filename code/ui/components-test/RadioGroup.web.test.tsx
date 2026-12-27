import '@testing-library/jest-dom'

import { getDefaultTamaguiConfig } from '@tamagui/config-default'
import { TamaguiProvider, createTamagui } from '@tamagui/core'
import { RadioGroup } from '@tamagui/radio-group'
import { act, fireEvent, render, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, test, vi } from 'vitest'

const config = createTamagui(getDefaultTamaguiConfig())

afterEach(() => {
  vi.restoreAllMocks()
})

describe('RadioGroup indicator', () => {
  test('does not forward theme interaction props to the DOM', () => {
    const errors: string[] = []
    vi.spyOn(console, 'error').mockImplementation((...args) => {
      errors.push(args.join(' '))
    })

    const rendered = render(
      <TamaguiProvider config={config} defaultTheme="light">
        <RadioGroup defaultValue="one" aria-label="choices">
          <RadioGroup.Item value="one">
            <RadioGroup.Indicator data-testid="radio-indicator" />
          </RadioGroup.Item>
        </RadioGroup>
      </TamaguiProvider>
    )

    expect(rendered.getByTestId('radio-indicator')).toBeVisible()
    expect(errors.filter((message) => message.includes('pressTheme'))).toEqual([])
  })
})

test('arrow navigation selects the focused radio even after a quick key release', async () => {
  const onValueChange = vi.fn()
  const onFocus = vi.fn()
  const onPress = vi.fn()
  const ref = vi.fn()
  const rendered = render(
    <TamaguiProvider config={config} defaultTheme="light">
      <form data-testid="choices">
        <RadioGroup defaultValue="one" name="choice" onValueChange={onValueChange}>
          <RadioGroup.Item value="one" data-testid="one" />
          <RadioGroup.Item
            value="two"
            data-testid="two"
            ref={ref}
            onFocus={onFocus}
            onPress={onPress}
          />
        </RadioGroup>
      </form>
    </TamaguiProvider>
  )

  const first = rendered.getByTestId('one')
  const second = rendered.getByTestId('two')
  act(() => first.focus())
  fireEvent.keyDown(first, { key: 'ArrowDown' })
  fireEvent.keyUp(first, { key: 'ArrowDown' })

  await waitFor(() => expect(second).toHaveFocus())
  expect(second).toBeChecked()
  expect(first).not.toBeChecked()
  expect(onFocus).toHaveBeenCalledTimes(1)
  expect(ref).toHaveBeenLastCalledWith(second)
  expect(onPress).toHaveBeenCalledTimes(1)
  expect(onValueChange).toHaveBeenCalledExactlyOnceWith('two')
  const form = rendered.getByTestId('choices') as HTMLFormElement
  expect(new FormData(form).get('choice')).toBe('two')
})

test('an arrow key in another control does not select a radio on focus', () => {
  const onValueChange = vi.fn()
  const rendered = render(
    <TamaguiProvider config={config} defaultTheme="light">
      <input data-testid="other" />
      <RadioGroup defaultValue="one" onValueChange={onValueChange}>
        <RadioGroup.Item value="one" />
        <RadioGroup.Item value="two" data-testid="target" />
      </RadioGroup>
    </TamaguiProvider>
  )

  const input = rendered.getByTestId('other')
  const target = rendered.getByTestId('target')
  act(() => input.focus())
  fireEvent.keyDown(input, { key: 'ArrowDown' })
  act(() => target.focus())
  fireEvent.keyUp(target, { key: 'ArrowDown' })

  expect(target).toHaveFocus()
  expect(target).not.toBeChecked()
  expect(onValueChange).not.toHaveBeenCalled()
})
