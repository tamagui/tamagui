/**
 * Copyright (c) Nicolas Gallagher
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type {
  ResponderTouchHistoryStore,
  TouchHistory,
} from './ResponderTouchHistoryStore'
import { getBoundingClientRect } from './utils'

export type ResponderEvent = {
  bubbles: boolean
  cancelable: boolean
  currentTarget: any
  defaultPrevented: boolean | null
  dispatchConfig: {
    registrationName?: string
    phasedRegistrationNames?: {
      bubbled: string
      captured: string
    }
  }
  eventPhase: number | null
  isDefaultPrevented: () => boolean
  isPropagationStopped: () => boolean
  isTrusted: boolean | null
  preventDefault: () => void
  stopPropagation: () => void
  nativeEvent: TouchEvent
  persist: () => void
  target: any | null
  timeStamp: number
  touchHistory: TouchHistory
}

const emptyFunction = () => {}
const emptyObject = {}
const emptyArray = []

/**
 * Touch identifiers are only unique while a touch is active and can be any
 * integer: Safari produces very large values and Firefox for iOS negative ones.
 * Each active touch keeps the lowest free slot for its whole lifetime, so
 * simultaneous touches never share a `touchBank` record (a modulo would map
 * 101 and 121 to the same slot) and the bank stays as small as the number of
 * fingers on the screen.
 */
const touchSlots = new Map<number, number>()

function normalizeIdentifier(identifier: number): number {
  const slot = touchSlots.get(identifier)
  return slot === undefined ? 0 : slot
}

/**
 * Assigns slots to touches that just started and frees slots of touches the
 * browser no longer reports (for example after a lost touchend when a node
 * unmounts mid-gesture), marking their records inactive.
 */
function syncTouchSlots(domEvent: any, touchHistoryStore: ResponderTouchHistoryStore) {
  const present = new Set<number>()
  for (const list of [domEvent.touches, domEvent.changedTouches]) {
    if (!list) continue
    for (let i = 0; i < list.length; i++) present.add(list[i].identifier)
  }
  const used = new Set<number>()
  touchSlots.forEach((slot, identifier) => {
    if (present.has(identifier)) {
      used.add(slot)
      return
    }
    touchSlots.delete(identifier)
    const record = touchHistoryStore?.touchHistory?.touchBank[slot]
    if (record) record.touchActive = false
  })
  present.forEach((identifier) => {
    if (touchSlots.has(identifier)) return
    let slot = 0
    while (used.has(slot)) slot++
    used.add(slot)
    touchSlots.set(identifier, slot)
  })
}

/** Frees the slots of touches that ended or were cancelled by this event. */
function releaseTouchSlots(domEvent: any) {
  if (domEvent.type !== 'touchend' && domEvent.type !== 'touchcancel') return
  const list = domEvent.changedTouches
  for (let i = 0; i < list.length; i++) touchSlots.delete(list[i].identifier)
}

/**
 * Converts a native DOM event to a ResponderEvent.
 * Mouse events are transformed into fake touch events.
 */
export function createResponderEvent(
  domEvent: any,
  responderTouchHistoryStore: ResponderTouchHistoryStore
): ResponderEvent {
  // Only touch events carry touch lists. terminateResponder() and mouse events must
  // not release the slots of fingers that are still on the screen.
  if (domEvent.changedTouches) syncTouchSlots(domEvent, responderTouchHistoryStore)
  let rect
  let propagationWasStopped = false
  let changedTouches
  let touches

  const domEventChangedTouches = domEvent.changedTouches
  const domEventType = domEvent.type

  const metaKey = domEvent.metaKey === true
  const shiftKey = domEvent.shiftKey === true
  const force = domEventChangedTouches?.[0].force || 0
  const identifier = domEventChangedTouches?.[0]
    ? normalizeIdentifier(domEventChangedTouches[0].identifier)
    : 0
  const clientX = domEventChangedTouches?.[0].clientX || domEvent.clientX
  const clientY = domEventChangedTouches?.[0].clientY || domEvent.clientY
  const pageX = domEventChangedTouches?.[0].pageX || domEvent.pageX
  const pageY = domEventChangedTouches?.[0].pageY || domEvent.pageY
  const preventDefault =
    typeof domEvent.preventDefault === 'function'
      ? domEvent.preventDefault.bind(domEvent)
      : emptyFunction
  const timestamp = domEvent.timeStamp

  function normalizeTouches(touches) {
    return Array.prototype.slice.call(touches).map((touch) => {
      return {
        force: touch.force,
        identifier: normalizeIdentifier(touch.identifier),
        get locationX() {
          return locationX(touch.clientX)
        },
        get locationY() {
          return locationY(touch.clientY)
        },
        pageX: touch.pageX,
        pageY: touch.pageY,
        target: touch.target,
        timestamp,
      }
    })
  }

  if (domEventChangedTouches != null) {
    changedTouches = normalizeTouches(domEventChangedTouches)
    touches = normalizeTouches(domEvent.touches)
  } else {
    const emulatedTouches = [
      {
        force,
        identifier,
        get locationX() {
          return locationX(clientX)
        },
        get locationY() {
          return locationY(clientY)
        },
        pageX,
        pageY,
        target: domEvent.target,
        timestamp,
      },
    ]
    changedTouches = emulatedTouches
    touches =
      domEventType === 'mouseup' || domEventType === 'dragstart'
        ? emptyArray
        : emulatedTouches
  }

  const responderEvent = {
    bubbles: true,
    cancelable: true,
    // `currentTarget` is set before dispatch
    currentTarget: null,
    defaultPrevented: domEvent.defaultPrevented,
    dispatchConfig: emptyObject,
    eventPhase: domEvent.eventPhase,
    isDefaultPrevented() {
      return domEvent.defaultPrevented
    },
    isPropagationStopped() {
      return propagationWasStopped
    },
    isTrusted: domEvent.isTrusted,
    nativeEvent: {
      altKey: false,
      ctrlKey: false,
      metaKey,
      shiftKey,
      changedTouches,
      force,
      identifier,
      get locationX() {
        return locationX(clientX)
      },
      get locationY() {
        return locationY(clientY)
      },
      pageX,
      pageY,
      target: domEvent.target,
      timestamp,
      touches,
      type: domEventType,
    },
    persist: emptyFunction,
    preventDefault,
    stopPropagation() {
      propagationWasStopped = true
    },
    target: domEvent.target,
    timeStamp: timestamp,
    touchHistory: responderTouchHistoryStore.touchHistory,
  }

  // Using getters and functions serves two purposes:
  // 1) The value of `currentTarget` is not initially available.
  // 2) Measuring the clientRect may cause layout jank and should only be done on-demand.
  function locationX(x) {
    rect = rect || getBoundingClientRect(responderEvent.currentTarget)
    if (rect) {
      return x - rect.left
    }
  }
  function locationY(y) {
    rect = rect || getBoundingClientRect(responderEvent.currentTarget)
    if (rect) {
      return y - rect.top
    }
  }

  releaseTouchSlots(domEvent)
  return responderEvent as any
}
