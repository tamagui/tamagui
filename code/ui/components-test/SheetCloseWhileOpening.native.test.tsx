import { Adapt, AdaptParent } from '@tamagui/adapt'
import { getDefaultTamaguiConfig } from '@tamagui/config-default'
import { TamaguiProvider, createTamagui } from '@tamagui/core'
import { PortalProvider } from '@tamagui/portal'
import { Sheet } from '@tamagui/sheet'
import { Paragraph } from '@tamagui/text'
import TestRenderer, { act } from 'react-test-renderer'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'

const conf = createTamagui(getDefaultTamaguiConfig())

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

function App({ open }: { open: boolean }) {
  return (
    <TamaguiProvider config={conf} defaultTheme="light">
      <PortalProvider shouldAddRootHost>
        <Sheet modal open={open} unmountChildrenWhenHidden>
          <Sheet.Overlay testID="overlay" />
          <Sheet.Container>
            <Paragraph>sheet content</Paragraph>
          </Sheet.Container>
        </Sheet>
      </PortalProvider>
    </TamaguiProvider>
  )
}

async function setOpen(open: boolean) {
  await act(async () => {
    if (rendered) rendered.update(<App open={open} />)
    else rendered = TestRenderer.create(<App open={open} />)
  })
}

async function layout() {
  await act(async () => {
    for (const node of rendered!.root.findAll(
      (node) => typeof node.props.onLayout === 'function'
    )) {
      node.props.onLayout({
        nativeEvent: { layout: { x: 0, y: 0, width: 390, height: 300 } },
      })
    }
  })
}

// closes the sheet from inside, with no parent render in between
function pressOverlay() {
  const [overlay] = rendered!.root.findAll(
    (node) => node.props.testID === 'overlay' && typeof node.props.onPress === 'function'
  )
  overlay.props.onPress({})
}

const isContentMounted = () =>
  rendered!.root.findAll((node) => node.children.includes('sheet content')).length > 0

describe('native modal Sheet closed before its open animation starts', () => {
  test('unmounts when it closes before it is measured', async () => {
    await setOpen(true)
    await setOpen(false)
    await layout()
    await act(async () => vi.advanceTimersByTime(2000))
    expect(isContentMounted()).toBe(false)
  })

  test('unmounts when it closes right after it is measured', async () => {
    await setOpen(true)
    await layout()
    await setOpen(false)
    await act(async () => vi.advanceTimersByTime(2000))
    expect(isContentMounted()).toBe(false)
  })

  test('unmounts when it closes in the same update that starts the animation', async () => {
    await setOpen(true)
    await layout()
    await act(async () => {
      vi.advanceTimersByTime(10)
      pressOverlay()
    })
    await act(async () => vi.advanceTimersByTime(2000))
    expect(isContentMounted()).toBe(false)
  })

  test('opens again after an early close', async () => {
    await setOpen(true)
    await layout()
    await setOpen(false)
    await act(async () => vi.advanceTimersByTime(2000))
    await setOpen(true)
    await layout()
    await act(async () => vi.advanceTimersByTime(2000))
    expect(isContentMounted()).toBe(true)
  })

  test('releases an adapted sheet that leaves before it opens', async () => {
    const transitions: string[] = []
    const adapted = (when: boolean) => (
      <TamaguiProvider config={conf} defaultTheme="light">
        <PortalProvider shouldAddRootHost>
          <AdaptParent scope="SheetCloseWhileOpening" open>
            <Adapt when={when}>
              <Sheet
                modal
                onTransition={(e) =>
                  transitions.push(`${e.cause} ${e.phase} ${e.finished}`)
                }
              >
                <Sheet.Container>
                  <Paragraph>sheet content</Paragraph>
                </Sheet.Container>
              </Sheet>
            </Adapt>
          </AdaptParent>
        </PortalProvider>
      </TamaguiProvider>
    )
    await act(async () => {
      rendered = TestRenderer.create(adapted(true))
    })
    expect(isContentMounted()).toBe(true)

    await act(async () => rendered!.update(adapted(false)))
    await layout()
    await act(async () => vi.advanceTimersByTime(2000))
    expect(isContentMounted()).toBe(false)
    expect(transitions).toEqual(['close start undefined', 'close end true'])
  })
})
