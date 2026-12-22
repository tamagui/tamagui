import { getDefaultTamaguiConfig } from '@tamagui/config-default'
import { TamaguiProvider, createTamagui } from '@tamagui/core'
import { PortalProvider } from '@tamagui/portal'
import { Sheet } from '@tamagui/sheet'
import { act, cleanup, render } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

const conf = createTamagui(getDefaultTamaguiConfig())

beforeEach(() => {
  vi.useFakeTimers()
  // a screen taller than the viewport puts the close target past the sheet's edge
  vi.spyOn(window.screen, 'height', 'get').mockReturnValue(window.innerHeight + 200)
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(
    new DOMRect(0, 0, 390, 300)
  )
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.useRealTimers()
})

test('a modal Sheet closed right after it is measured reports one close', async () => {
  const transitions: string[] = []
  const sheet = (open: boolean) => (
    <TamaguiProvider config={conf} defaultTheme="light">
      <PortalProvider shouldAddRootHost>
        <Sheet
          modal
          open={open}
          onTransition={(e) => transitions.push(`${e.cause} ${e.phase} ${e.finished}`)}
        >
          <Sheet.Overlay />
          <Sheet.Container />
        </Sheet>
      </PortalProvider>
    </TamaguiProvider>
  )
  const { rerender } = render(sheet(true))
  await act(async () => {})
  rerender(sheet(false))
  await act(async () => vi.advanceTimersByTime(2000))
  expect(transitions).toEqual(['close start undefined', 'close end true'])
})
