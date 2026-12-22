import { getDefaultTamaguiConfig } from '@tamagui/config-default'
import { TamaguiProvider, createTamagui } from '@tamagui/core'
import { PortalProvider } from '@tamagui/portal'
import { Sheet } from '@tamagui/sheet'
import { Paragraph } from '@tamagui/text'
import { SafeAreaInsetsContext } from 'react-native-safe-area-context'
import TestRenderer, { act } from 'react-test-renderer'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'

const conf = createTamagui(getDefaultTamaguiConfig())
const screenHeight = 700
const topInset = 59

let rendered: TestRenderer.ReactTestRenderer | null = null

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(async () => {
  await act(async () => {
    rendered?.unmount()
  })
  rendered = null
  vi.useRealTimers()
})

async function openFitSheet(props: { modal: boolean }) {
  await act(async () => {
    rendered = TestRenderer.create(
      <SafeAreaInsetsContext.Provider
        value={{ top: topInset, right: 0, bottom: 34, left: 0 }}
      >
        <TamaguiProvider config={conf} defaultTheme="light">
          <PortalProvider shouldAddRootHost>
            <Sheet open snapPointsMode="fit" {...props}>
              <Sheet.Container>
                <Paragraph>content</Paragraph>
              </Sheet.Container>
            </Sheet>
          </PortalProvider>
        </TamaguiProvider>
      </SafeAreaInsetsContext.Provider>
    )
  })
  // the content fills the whole screen
  await act(async () => {
    for (const node of rendered!.root.findAll(
      (node) => typeof node.props.onLayout === 'function'
    )) {
      node.props.onLayout({
        nativeEvent: { layout: { x: 0, y: 0, width: 390, height: screenHeight } },
      })
    }
  })
  await act(async () => vi.advanceTimersByTime(2000))
}

// the animated view that holds the sheet: the one that is moved by a transform
function frameStyle() {
  const styles = rendered!.root
    .findAll((node) => typeof node.type === 'string')
    .map((node) => Object.assign({}, ...[node.props.style].flat(Infinity)))
  return styles.find((style) => style.transform && style.position === 'absolute')
}

describe('native Sheet with snapPointsMode="fit"', () => {
  test('a modal sheet stops below the top safe area', async () => {
    await openFitSheet({ modal: true })
    expect(frameStyle().maxHeight).toBe(screenHeight - topInset)
  })

  test('an inline sheet is not capped to the screen', async () => {
    await openFitSheet({ modal: false })
    expect(frameStyle().maxHeight).toBeUndefined()
  })
})
