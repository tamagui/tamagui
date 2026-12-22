import type {
  AnimatedNumberStrategy,
  TamaguiChangeEventDetails,
  TransitionProp,
} from '@tamagui/core'
import type { PortalProps } from '@tamagui/portal'
import type { PanResponderConfig } from '@tamagui/react-native-pan-responder'
import type { RemoveScroll } from '@tamagui/remove-scroll'
import type { ComponentType, ReactNode, Ref } from 'react'
import type { ViewInstance as View } from '@tamagui/react-native-types'
import type React from 'react'

export type SheetScopes = string

export type SheetScopedProps<P> = Omit<P, 'scope'> & {
  scope?: SheetScopes
}

export type SheetProps = SheetScopedProps<{
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: OpenChangeHandler

  /**
   * Control the index of the position in the `snapPoints` array
   */
  position?: number

  /**
   * Initial position from the `snapPoints` array
   */
  defaultPosition?: number

  /**
   * Array of pixels or percents the Sheet will attempt to move to when dragged.
   * The first is the topmost and default when first opened via open prop.
   */
  snapPoints?: (string | number)[]

  snapPointsMode?: SnapPointsMode
  onPositionChange?: PositionChangeHandler
  children?: ReactNode
  dismissOnOverlayPress?: boolean
  dismissOnSnapToBottom?: boolean

  /**
   * Disables the RemoveScroll behavior that prevents body scrolling while sheet is open.
   * By default, RemoveScroll is enabled when the sheet is open and modal.
   */
  disableRemoveScroll?: boolean

  transitionConfig?: AnimatedNumberStrategy

  /**
   * By default Sheet will prefer the open prop over a parent component that is
   * controlling it via Adapt. In general if you want to Adapt to a sheet, you'd
   * leave the open prop undefined. If you'd like to have the parent override the
   * prop you've set manually on Sheet, set this to true.
   */
  preferAdaptParentOpenState?: boolean

  /**
   * (experimental) Remove the children while hidden (to save some performance, but can cause issues with animations)
   */
  unmountChildrenWhenHidden?: boolean

  /**
   * By default a fully-closed sheet wrapper is hidden with `display: 'none'`.
   * Set this to keep the closed wrapper laid out (e.g. for native visual effects
   * that cannot initialize below a hidden ancestor). `pointerEvents` still gates
   * interaction while closed.
   */
  disableHideWhenClosed?: boolean

  /**
   * Adapts the sheet to use native sheet on the given platform (if available)
   * The iOS system sheet does not expose continuous position, so
   * `Sheet.useAnimatedPosition` and `onTransition` are unavailable in this mode.
   */
  native?: 'ios'[] | boolean

  /**
   * Pass if you're using the CSS animation driver
   */
  transition?: TransitionProp
  handleDisableScroll?: boolean
  disableDrag?: boolean
  modal?: boolean
  /**
   * Accessible name for the sheet's dialog on web. Applied to the element
   * carrying `role="dialog"` when `modal` is true.
   */
  'aria-label'?: string
  /**
   * Id of the element labelling the sheet's dialog on web. Applied to the
   * element carrying `role="dialog"` when `modal` is true.
   */
  'aria-labelledby'?: string
  zIndex?: number
  portalProps?: PortalProps
  /**
   * Makes the sheet move up when the mobile keyboard opens so the focused input remains visible.
   * Works on native (via keyboard events) and on mobile web (via the VisualViewport API).
   */
  moveOnKeyboardChange?: boolean
  containerComponent?: React.ComponentType<any>

  /**
   * Fires at the start and end of the sheet's position transition. `cause` is
   * `open` when moving from closed, `close` when moving off screen, and `snap`
   * when moving between snap points while open. On the `end` phase, `finished`
   * is `false` when the transition was interrupted (e.g. a close canceled by a
   * re-open). `position` is the resolved translateY (px from screen top) target.
   * Available on Tamagui's custom Sheet, not the native iOS system sheet.
   */
  onTransition?: (e: SheetTransitionEvent) => void

  /**
   * (Web only) Called when Escape is pressed while this is the top-most open
   * modal sheet. Call `details.cancel()` to keep the sheet open.
   */
  onEscapeKeyDown?: (
    details: TamaguiChangeEventDetails<'escape-key', KeyboardEvent>
  ) => void
}>

export type SheetTransitionCause = 'open' | 'close' | 'snap'

export type SheetTransitionEvent = {
  phase: 'start' | 'end'
  cause: SheetTransitionCause
  position: number
  finished?: boolean
}

export type PositionChangeHandler = (position: number) => void

type OpenChangeHandler =
  | ((open: boolean) => void)
  | React.Dispatch<React.SetStateAction<boolean>>

export type RemoveScrollProps = React.ComponentProps<typeof RemoveScroll>

export type SnapPointsMode = 'percent' | 'constant' | 'fit' | 'mixed'

export type ScrollBridge = {
  enabled: boolean
  y: number
  paneY: number
  paneMinY: number
  scrollStartY: number
  hasScrollableContent: boolean
  drag: (dy: number) => void
  release: (state: { dragAt: number; vy: number }) => void
  scrollLock: boolean
  isParentDragging: boolean
  onParentDragging: (props: (val: boolean) => void) => () => void
  setParentDragging: (val: boolean) => void
  onFinishAnimate?: () => void
  // gesture handler state for RNGH integration
  blockPan?: boolean
  initialPosition?: number
  isScrollablePositionLocked?: boolean
  // control scroll enabled state for RNGH coordination
  // lockTo parameter: when disabling, lock scroll to this position (undefined = current position)
  setScrollEnabled?: (enabled: boolean, lockTo?: number) => void
  // track touch position for direction detection in RNGH
  _lastTouchY?: number
  // scroll lock position for forcing scroll back when pan handles
  scrollLockY?: number
  // keep scroll locked while a drag that started below the top snap is still
  // deciding whether to hand off into content scrolling.
  lockScrollAtTop?: boolean
  // force scroll to position (compensates for async setNativeProps)
  forceScrollTo?: (y: number) => void
  // whether sheet is at top position (for scroll enable/disable)
  isAtTop?: boolean
  // snap sheet to a specific position (for handoff UP)
  snapToPosition?: (positionIndex: number) => void
  // re-baseline the pan drag origin to the current animated position. the web
  // scroll-view hook calls this on each transition into pan ownership so a
  // scroll→pan handoff resumes from where the sheet is, not a stale origin.
  startPanDrag?: () => void
  // web only: true while a touch is active on the ScrollView node. The web
  // scroll-view gesture hook owns drag detection for those touches (it calls
  // drag/release on this bridge), so the PanResponder must NOT also grant for
  // them — otherwise two systems drive the animated position and it jitters.
  scrollNodeTouched?: boolean
}

// keyboard controller sheet types

export interface KeyboardControllerSheetOptions {
  /**
   * Whether keyboard handling is enabled.
   * When false, the hook is a no-op.
   */
  enabled: boolean
}

export interface KeyboardControllerSheetResult {
  /**
   * Whether keyboard-controller is available and enabled.
   */
  keyboardControllerEnabled: boolean

  /**
   * Current keyboard height (0 when hidden).
   * On web or when keyboard-controller is not available, always 0.
   */
  keyboardHeight: number

  /**
   * Whether the keyboard is currently visible.
   */
  isKeyboardVisible: boolean

  /**
   * Dismiss the keyboard programmatically.
   * Called when sheet closes to dismiss the keyboard.
   */
  dismissKeyboard: () => void

  /**
   * Ref to pause keyboard hide state updates (action-sheet pattern).
   * When true, keyboard hide events are ignored — keeps isKeyboardVisible=true
   * and keyboardHeight at their last values during drag.
   */
  pauseKeyboardHandler: React.RefObject<boolean>

  /**
   * Flush any keyboard hide event that was suppressed while paused.
   * Call after drag ends to reconcile actual keyboard state.
   */
  flushPendingHide: () => void
}

export type SheetDragSurfaceProps = {
  /** react-native-gesture-handler is set up and owns the drag (native only) */
  gestureHandlerEnabled: boolean
  /** the `Gesture.Pan` to attach when gesture handler owns the drag */
  panGesture: any
  /** the PanResponder config to drive the drag with otherwise, null when dragging is off */
  panConfig: PanResponderConfig | null
  children?: ReactNode
}

export type SheetNativePlatforms = 'ios'

export type NativeSheetSnapPoint =
  | { type: 'percent'; value: number }
  | { type: 'height'; value: number }
  | { type: 'fit' }

export type NativeSheetRendererProps = Omit<
  SheetProps,
  | 'open'
  | 'defaultOpen'
  | 'onOpenChange'
  | 'snapPoints'
  | 'position'
  | 'defaultPosition'
  | 'onPositionChange'
  | 'children'
> & {
  open: boolean
  onOpenChange: (open: boolean) => void
  snapPoints: readonly NativeSheetSnapPoint[]
  position: number
  onPositionChange: (position: number) => void
  /** report physical removal after accepted close; never report an interrupted close. */
  onDismiss: () => void
  children: ReactNode
  ref?: Ref<View>
}

export type NativeSheetRenderer = ComponentType<NativeSheetRendererProps>
