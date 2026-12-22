import { getDefaultTamaguiConfig } from '@tamagui/config-default'
import { TamaguiProvider, createTamagui } from '@tamagui/core'
import { PortalProvider } from '@tamagui/portal'
import { Sheet } from '@tamagui/sheet'
import { Paragraph } from '@tamagui/text'
import { useEffect } from 'react'
import TestRenderer, { act } from 'react-test-renderer'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'

// records every move the sheet asks the driver for
const baseConfig = getDefaultTamaguiConfig()
const baseAnimations = baseConfig.animations as any
const moves: { value: number; type?: string }[] = []
// when set, a move ends only when the test ends it
let holdMoves = false
let finishHeldMove: (() => void) | undefined
const recordingAnimations = {
  ...baseAnimations,
  useAnimatedNumber(initial: number) {
    const animated = baseAnimations.useAnimatedNumber(initial)
    return {
      ...animated,
      setValue(value: number, config?: { type?: string }, onFinish?: () => void) {
        moves.push({ value, type: config?.type })
        if (holdMoves) finishHeldMove = onFinish
        else animated.setValue(value, config, onFinish)
      },
    }
  },
}
const conf = createTamagui({ ...baseConfig, animations: recordingAnimations })

let rendered: TestRenderer.ReactTestRenderer | null = null

beforeEach(() => {
  vi.useFakeTimers()
  moves.length = 0
  holdMoves = false
})

afterEach(async () => {
  await act(async () => {
    rendered?.unmount()
  })
  rendered = null
  vi.useRealTimers()
})

function App({ open, onOpened }: { open: boolean; onOpened?: () => void }) {
  useEffect(() => {
    if (open) onOpened?.()
  }, [open])
  return (
    <TamaguiProvider config={conf} defaultTheme="light">
      <PortalProvider shouldAddRootHost>
        <Sheet modal open={open} snapPoints={[50]} unmountChildrenWhenHidden>
          <Sheet.Overlay />
          <Sheet.Container>
            <Paragraph>content</Paragraph>
          </Sheet.Container>
        </Sheet>
      </PortalProvider>
    </TamaguiProvider>
  )
}

async function setOpen(open: boolean, onOpened?: () => void) {
  const app = <App open={open} onOpened={onOpened} />
  await act(async () => {
    if (rendered) rendered.update(app)
    else rendered = TestRenderer.create(app)
  })
  await act(async () => vi.advanceTimersByTime(2000))
}

async function layout() {
  await act(async () => {
    for (const node of rendered!.root.findAll(
      (node) => typeof node.props.onLayout === 'function'
    )) {
      node.props.onLayout({
        nativeEvent: { layout: { x: 0, y: 0, width: 390, height: 350 } },
      })
    }
  })
  await act(async () => vi.advanceTimersByTime(2000))
}

describe('native modal Sheet with unmountChildrenWhenHidden', () => {
  test('waits for the layout of its new frame before it animates open again', async () => {
    await setOpen(true)
    await layout()
    const firstOpen = moves.splice(0)
    expect(firstOpen.map((move) => move.type)).toEqual(['direct', 'spring'])

    await setOpen(false)
    moves.length = 0

    await setOpen(true)
    expect(moves).toEqual([])

    await layout()
    expect(moves).toEqual(firstOpen)
  })

  test('keeps its frame when it reopens as the close animation ends', async () => {
    await setOpen(true)
    await layout()
    const opened = moves.at(-1)

    holdMoves = true
    await setOpen(false)
    holdMoves = false
    moves.length = 0

    // the close ends before react renders the reopen, so one render has both
    await setOpen(true, finishHeldMove)
    expect(moves).toEqual([opened])
  })
})
