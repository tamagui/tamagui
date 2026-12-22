/**
 * Copyright (c) Nicolas Gallagher
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import * as React from 'react'

import * as ResponderSystem from './ResponderSystem'

export * from './utils'

const emptyObject = {}

const Attached = new WeakMap<any, boolean>()
const Ids = new WeakMap<any, string>()

export function useResponderEvents(
  hostRef: any,
  configIn: ResponderSystem.ResponderConfig = emptyObject
) {
  const config = getResponderConfigIfDefined(configIn)

  // Register and unregister with the Responder System as necessary
  React.useEffect(() => {
    if (config === emptyObject) return

    // read the node here, not in render: the ref is still empty during the first
    // render, and a component that renders only once would never get its listeners
    const node = getHostNode(hostRef)

    ResponderSystem.attachListeners()

    if (!Ids.has(hostRef)) {
      Ids.set(hostRef, `${Math.random()}`)
    }
    const id = Ids.get(hostRef)!

    ResponderSystem.addNode(id, node, config)
    Attached.set(hostRef, true)

    return () => {
      ResponderSystem.removeNode(node)
      Attached.set(hostRef, false)
    }
  }, [config, hostRef])

  if (process.env.NODE_ENV === 'development') {
    React.useDebugValue({
      isResponder: getHostNode(hostRef) === ResponderSystem.getResponderNode(),
    })
    React.useDebugValue(config)
  }
}

// tamagui + rnw compat. a link element has a `host` of its own, the host of its
// url as a string, so only an object counts
function getHostNode(hostRef: any) {
  const current = hostRef?.current
  return current?.host && typeof current.host === 'object' ? current.host : current
}

export function getResponderConfigIfDefined({
  onMoveShouldSetResponder,
  onMoveShouldSetResponderCapture,
  onResponderEnd,
  onResponderGrant,
  onResponderMove,
  onResponderReject,
  onResponderRelease,
  onResponderStart,
  onResponderTerminate,
  onResponderTerminationRequest,
  onScrollShouldSetResponder,
  onScrollShouldSetResponderCapture,
  onSelectionChangeShouldSetResponder,
  onSelectionChangeShouldSetResponderCapture,
  onStartShouldSetResponder,
  onStartShouldSetResponderCapture,
}: ResponderSystem.ResponderConfig): ResponderSystem.ResponderConfig {
  return onMoveShouldSetResponder ||
    onMoveShouldSetResponderCapture ||
    onResponderEnd ||
    onResponderGrant ||
    onResponderMove ||
    onResponderReject ||
    onResponderRelease ||
    onResponderStart ||
    onResponderTerminate ||
    onResponderTerminationRequest ||
    onScrollShouldSetResponder ||
    onScrollShouldSetResponderCapture ||
    onSelectionChangeShouldSetResponder ||
    onSelectionChangeShouldSetResponderCapture ||
    onStartShouldSetResponder ||
    onStartShouldSetResponderCapture
    ? {
        onMoveShouldSetResponder,
        onMoveShouldSetResponderCapture,
        onResponderEnd,
        onResponderGrant,
        onResponderMove,
        onResponderReject,
        onResponderRelease,
        onResponderStart,
        onResponderTerminate,
        onResponderTerminationRequest,
        onScrollShouldSetResponder,
        onScrollShouldSetResponderCapture,
        onSelectionChangeShouldSetResponder,
        onSelectionChangeShouldSetResponderCapture,
        onStartShouldSetResponder,
        onStartShouldSetResponderCapture,
      }
    : emptyObject
}
