import { useResponderEvents } from '@tamagui/react-native-use-responder-events'
import { cleanup, fireEvent, render } from '@testing-library/react'
import * as React from 'react'
import { afterEach, describe, expect, test, vi } from 'vitest'

function Responder({ as: Tag, onStart, ...props }: any) {
  const ref = React.useRef(null)
  useResponderEvents(ref, { onStartShouldSetResponder: onStart })
  return <Tag ref={ref} data-testid="responder" {...props} />
}

function press(element: HTMLElement) {
  fireEvent.mouseDown(element, { button: 0, buttons: 1 })
  fireEvent.mouseUp(element, { button: 0 })
}

afterEach(cleanup)

describe('useResponderEvents', () => {
  test('attaches to an element that renders only once', () => {
    const onStart = vi.fn(() => true)
    const { getByTestId } = render(<Responder as="div" onStart={onStart} />)
    press(getByTestId('responder'))
    expect(onStart).toHaveBeenCalledTimes(1)
  })

  test('attaches to a link, whose own host is a string', () => {
    const onStart = vi.fn(() => true)
    const { getByTestId } = render(
      <Responder as="a" href="https://tamagui.dev/ui" onStart={onStart} />
    )
    press(getByTestId('responder'))
    expect(onStart).toHaveBeenCalledTimes(1)
  })
})
