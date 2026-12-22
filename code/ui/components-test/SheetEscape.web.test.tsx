import { getDefaultTamaguiConfig } from '@tamagui/config-default'
import { TamaguiProvider, createTamagui } from '@tamagui/core'
import { PortalProvider } from '@tamagui/portal'
import { Sheet, type SheetProps } from '@tamagui/sheet'
import { cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, describe, expect, test, vi } from 'vitest'

const conf = createTamagui(getDefaultTamaguiConfig())

function openSheet(props: SheetProps) {
  const onOpenChange = vi.fn()
  render(
    <TamaguiProvider config={conf} defaultTheme="light">
      <PortalProvider shouldAddRootHost>
        <Sheet modal open onOpenChange={onOpenChange} {...props}>
          <Sheet.Overlay />
          <Sheet.Container />
        </Sheet>
      </PortalProvider>
    </TamaguiProvider>
  )
  return onOpenChange
}

afterEach(cleanup)

describe('modal Sheet onEscapeKeyDown', () => {
  test('reports the key and closes', () => {
    const onEscapeKeyDown = vi.fn()
    const onOpenChange = openSheet({ onEscapeKeyDown })
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onEscapeKeyDown).toHaveBeenCalledTimes(1)
    expect(onEscapeKeyDown.mock.calls[0][0].reason).toBe('escape-key')
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  test('keeps the sheet open when it is canceled', () => {
    const onOpenChange = openSheet({ onEscapeKeyDown: (details) => details.cancel() })
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onOpenChange).not.toHaveBeenCalled()
  })

  test('a sheet that stays open does not pass the key to the sheet below', () => {
    const below = openSheet({})
    const above = openSheet({ onEscapeKeyDown: (details) => details.cancel() })
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(above).not.toHaveBeenCalled()
    expect(below).not.toHaveBeenCalled()
  })
})
