import { createStyledHOC, createRefComponent } from '@tamagui/core'
import { AnimatePresence } from '@tamagui/animate-presence'
import { isWeb } from '@tamagui/constants'
import { getGestureHandler } from '@tamagui/native'
import type { GetProps, TamaguiElement } from '@tamagui/core'
import { createStyledContext, styled, useEvent, View } from '@tamagui/core'
import { withStaticProperties } from '@tamagui/helpers'
import { Portal } from '@tamagui/portal'
import { XStack, YStack } from '@tamagui/stacks'
import { SizableText } from '@tamagui/text'
import * as React from 'react'
import type { SwipeDirection } from './types'
import type { ExternalToast, ToastT, ToastToDismiss, ToastType } from './ToastState'
import { ToastState } from './ToastState'
import type { BurntToastOptions } from './types'
import { dispatchNativeToast } from './dispatchNativeToast'
import { useAnimatedDragGesture } from './useAnimatedDragGesture'
import { useToastAnimations } from './useToastAnimations'
import { useReducedMotion } from './useReducedMotion'
import {
  DefaultCloseIcon,
  ToastActionFrame,
  ToastCloseFrame,
  ToastItemFrame,
  ToastPositionWrapper,
} from './ToastItemFrame'

// defaults
const VISIBLE_TOASTS_AMOUNT = 4
const VIEWPORT_OFFSET = 16
const TOAST_GAP = 14
const TOAST_LIFETIME = 4000
const FIXED_TOAST_HEIGHT = 72
const TIME_BEFORE_UNMOUNT = 200
const DEFAULT_HOTKEY: string[] = ['altKey', 'KeyT']

export type ToastPosition =
  | 'top-left'
  | 'top-center'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-center'
  | 'bottom-right'

/* -------------------------------------------------------------------------------------------------
 * Context
 * -----------------------------------------------------------------------------------------------*/

// Map of toastId -> height (keyed storage prevents ordering drift)
type HeightsMap = Record<string | number, number>

interface ToastContextValue {
  toasts: ToastT[]
  heights: HeightsMap
  setToastHeight: (toastId: string | number, height: number) => void
  removeToastHeight: (toastId: string | number) => void
  expanded: boolean
  setExpanded: React.Dispatch<React.SetStateAction<boolean>>
  interacting: boolean
  setInteracting: React.Dispatch<React.SetStateAction<boolean>>
  /** Trigger cooldown period after dismiss - prevents collapse during stack rebalance */
  triggerDismissCooldown: () => void
  /** Check if currently in dismiss cooldown */
  isInDismissCooldown: () => boolean
  removeToast: (toast: ToastT) => void
  position: ToastPosition
  duration: number
  gap: number
  visibleToasts: number
  swipeDirection: SwipeDirection
  swipeThreshold: number
  closeButton: boolean
  reducedMotion: boolean
  toastHeight: number
  native: boolean
  burntOptions?: Omit<BurntToastOptions, 'title' | 'message' | 'duration'>
  notificationOptions?: NotificationOptions
  icons?: ToastIcons
}

const ToastContext = createStyledContext<ToastContextValue>({}, 'Toast__')

const useToastContextValue = ToastContext.useStyledContext

function hasToastContext(ctx: Partial<ToastContextValue> | null | undefined) {
  return (
    !!ctx &&
    Array.isArray(ctx.toasts) &&
    typeof ctx.setToastHeight === 'function' &&
    typeof ctx.removeToast === 'function'
  )
}

function useToastContext(consumerName: string) {
  const ctx = useToastContextValue()

  if (!hasToastContext(ctx)) {
    throw new Error(`\`${consumerName}\` must be used within \`Toast\``)
  }

  return ctx
}

/* -------------------------------------------------------------------------------------------------
 * ToastItemContext - for auto-wiring Toast.Close (web only)
 * -----------------------------------------------------------------------------------------------*/

interface ToastItemContextValue {
  toast: ToastT
  handleClose: () => void
}

const ToastItemContext = React.createContext<ToastItemContextValue | null>(null)

function useToastItemContext() {
  const ctx = React.useContext(ToastItemContext)
  if (!ctx) {
    throw new Error('useToastItemContext must be used within Toast.Item or Toast.List')
  }
  return ctx
}

/* -------------------------------------------------------------------------------------------------
 * Icons
 * -----------------------------------------------------------------------------------------------*/

export interface ToastIcons {
  success?: React.ReactNode
  error?: React.ReactNode
  warning?: React.ReactNode
  info?: React.ReactNode
  loading?: React.ReactNode
  close?: React.ReactNode
}

/* Icons - users provide their own via icons prop, no built-in defaults */

/* -------------------------------------------------------------------------------------------------
 * Toast (Root)
 * -----------------------------------------------------------------------------------------------*/

export interface ToastRootProps {
  children: React.ReactNode
  /**
   * Only render toasts sent to this toaster id. Untargeted toasts render in
   * roots without an id.
   */
  toasterId?: string
  /**
   * Position of the toasts on screen
   * @default 'bottom-right'
   */
  position?: ToastPosition
  /**
   * Default duration for toasts in ms
   * @default 4000
   */
  duration?: number
  /**
   * Gap between toasts in pixels
   * @default 14
   */
  gap?: number
  /**
   * Number of toasts visible at once
   * @default 4
   */
  visibleToasts?: number
  /**
   * Direction toasts can be swiped to dismiss
   * @default 'auto'
   */
  swipeDirection?: SwipeDirection
  /**
   * Distance in pixels swipe must pass to dismiss
   * @default 50
   */
  swipeThreshold?: number
  /**
   * Fixed toast height in pixels for native stacking calculations.
   * On web, heights are measured dynamically.
   * @default 56
   */
  toastHeight?: number
  /**
   * Show close button on toasts
   * @default false
   */
  closeButton?: boolean
  /**
   * When true, toasts are always expanded (fanned out) instead of stacked.
   * @default false
   */
  expand?: boolean
  /**
   * Force reduced motion mode
   */
  reducedMotion?: boolean
  /**
   * When true, uses burnt native OS toasts on mobile instead of RN views.
   * @default false
   */
  native?: boolean
  /**
   * Options for burnt native toasts on mobile
   */
  burntOptions?: Omit<BurntToastOptions, 'title' | 'message' | 'duration'>
  /**
   * Options for web Notification API when native is true on web
   */
  notificationOptions?: NotificationOptions
  /**
   * Custom icons for toast types
   */
  icons?: ToastIcons
}

function resolveSwipeDirection(
  direction: SwipeDirection,
  position: ToastPosition
): Exclude<SwipeDirection, 'auto'> {
  if (direction !== 'auto') return direction
  const [yPosition, xPosition] = position.split('-') as [
    'top' | 'bottom',
    'left' | 'center' | 'right',
  ]
  if (!isWeb) {
    // on native, always use vertical swipe to avoid conflicting with
    // iOS/Android navigation back gesture (horizontal edge swipe)
    return yPosition === 'top' ? 'up' : 'down'
  }
  if (xPosition === 'left') return 'left'
  if (xPosition === 'right') return 'right'
  // center positions: horizontal swipe feels most natural
  return 'horizontal'
}

const ToastRoot = createRefComponent<TamaguiElement, ToastRootProps>(
  function ToastRoot(props, _ref) {
    const {
      children,
      toasterId,
      position = 'bottom-right',
      duration = TOAST_LIFETIME,
      gap = TOAST_GAP,
      visibleToasts = VISIBLE_TOASTS_AMOUNT,
      swipeDirection: swipeDirectionProp = 'auto',
      swipeThreshold = 50,
      toastHeight = FIXED_TOAST_HEIGHT,
      closeButton = false,
      expand = false,
      reducedMotion: reducedMotionProp,
      native = false,
      burntOptions,
      notificationOptions,
      icons,
    } = props

    const reducedMotion = useReducedMotion(reducedMotionProp)
    const [toasts, setToasts] = React.useState<ToastT[]>([])
    const [heights, setHeights] = React.useState<HeightsMap>({})
    const [localExpanded, setExpanded] = React.useState(false)
    const expanded = expand || localExpanded
    const [interacting, setInteracting] = React.useState(false)

    // Lock height updates during expand/collapse CSS transition to prevent
    // font-loading onLayout corrections from restarting the animation mid-flight.
    // useLayoutEffect fires before paint, so the lock is set before any onLayout callbacks.
    const heightsLockedRef = React.useRef(false)
    const prevExpandedRef = React.useRef(expanded)

    React.useLayoutEffect(() => {
      if (prevExpandedRef.current !== expanded) {
        heightsLockedRef.current = true
        prevExpandedRef.current = expanded
      }
      const timer = setTimeout(() => {
        heightsLockedRef.current = false
      }, 350)
      return () => clearTimeout(timer)
    }, [expanded])

    // Round + skip small changes to prevent cascading re-renders from
    // sub-pixel onLayout jitter during font loading or CSS transitions
    const setToastHeight = React.useCallback(
      (toastId: string | number, height: number) => {
        if (heightsLockedRef.current) return
        const rounded = Math.round(height)
        setHeights((prev) => {
          const existing = prev[toastId]
          if (existing != null && Math.abs(existing - rounded) <= 2) return prev
          return { ...prev, [toastId]: rounded }
        })
      },
      []
    )

    const removeToastHeight = React.useCallback((toastId: string | number) => {
      setHeights((prev) => {
        if (!(toastId in prev)) return prev
        const next = { ...prev }
        delete next[toastId]
        return next
      })
    }, [])

    // Cooldown after dismiss - prevents collapse while stack rebalances
    const dismissCooldownRef = React.useRef(false)
    const dismissCooldownTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(
      null
    )

    const triggerDismissCooldown = React.useCallback(() => {
      dismissCooldownRef.current = true
      if (dismissCooldownTimerRef.current) {
        clearTimeout(dismissCooldownTimerRef.current)
      }
      dismissCooldownTimerRef.current = setTimeout(() => {
        dismissCooldownRef.current = false
      }, 800)
    }, [])

    const isInDismissCooldown = React.useCallback(() => dismissCooldownRef.current, [])

    // Store object props in refs so the subscription effect doesn't
    // re-subscribe on every render when consumers pass inline objects.
    const burntOptionsRef = React.useRef(burntOptions)
    const notificationOptionsRef = React.useRef(notificationOptions)
    React.useEffect(() => {
      burntOptionsRef.current = burntOptions
    }, [burntOptions])
    React.useEffect(() => {
      notificationOptionsRef.current = notificationOptions
    }, [notificationOptions])

    // subscribe to toast state
    React.useEffect(() => {
      return ToastState.subscribe((toast) => {
        if ((toast as ToastToDismiss).dismiss) {
          setToasts((toasts) =>
            toasts.map((t) => (t.id === toast.id ? { ...t, delete: true } : t))
          )
          return
        }

        if ((toast as ToastT).toasterId !== toasterId) {
          return
        }

        // Native dispatch: intercept before entering state so no in-app toast renders.
        // On failure (e.g. permission denied), falls through to in-app.
        if (native) {
          const handled = dispatchNativeToast(toast as ToastT, {
            duration,
            burntOptions: burntOptionsRef.current,
            notificationOptions: notificationOptionsRef.current,
          })
          if (handled) return
        }

        setToasts((toasts) => {
          const idx = toasts.findIndex((t) => t.id === toast.id)
          if (idx !== -1) {
            return [
              ...toasts.slice(0, idx),
              // a re-created toast is shown again: drop the delete flag a
              // previous dismiss left on it, or it would never render again.
              { ...toasts[idx], ...toast, delete: false },
              ...toasts.slice(idx + 1),
            ]
          }
          return [toast as ToastT, ...toasts]
        })
      })
    }, [native, duration, toasterId])

    // collapse when 1 toast left, or when a new toast is added while expanded
    const prevToastCountRef = React.useRef(toasts.length)
    React.useEffect(() => {
      const prevCount = prevToastCountRef.current
      prevToastCountRef.current = toasts.length

      if (toasts.length <= 1 && !dismissCooldownRef.current) {
        setExpanded(false)
      } else if (toasts.length > prevCount && expanded) {
        // new toast added while expanded — collapse to show the new front toast
        setExpanded(false)
      }
    }, [toasts.length, expanded])

    const removeToast = React.useCallback((toastToRemove: ToastT) => {
      setToasts((toasts) => {
        if (!toasts.find((t) => t.id === toastToRemove.id)?.delete) {
          ToastState.dismiss(toastToRemove.id)
        }
        return toasts.filter(({ id }) => id !== toastToRemove.id)
      })
    }, [])

    const swipeDirection = resolveSwipeDirection(swipeDirectionProp, position)

    const contextValue: ToastContextValue = {
      toasts,
      heights,
      setToastHeight,
      removeToastHeight,
      expanded,
      setExpanded,
      interacting,
      setInteracting,
      triggerDismissCooldown,
      isInDismissCooldown,
      removeToast,
      position,
      duration,
      gap,
      visibleToasts,
      swipeDirection,
      swipeThreshold,
      toastHeight,
      closeButton,
      reducedMotion,
      native,
      burntOptions,
      notificationOptions,
      icons,
    }

    return <ToastContext.Provider {...contextValue}>{children}</ToastContext.Provider>
  }
)

/* -------------------------------------------------------------------------------------------------
 * ToastViewport
 * -----------------------------------------------------------------------------------------------*/

const ToastViewportFrame = styled(View, {
  displayName: 'ToastViewport',
  position: isWeb ? ('fixed' as any) : 'absolute',
  zIndex: 100000,
  pointerEvents: 'box-none',
  maxWidth: '100%',
  ...(isWeb && { width: 356 }),
  minHeight: 1,
})

export type ToastViewportProps = Omit<GetProps<typeof ToastViewportFrame>, 'offset'> & {
  /**
   * Offset from screen edge, kept as breathing room past the safe area: the
   * viewport edge itself sits at the `safe` style value (setup-safe-area on
   * native, env(safe-area-inset-*) on web), so pass a plain number here, not
   * `insets.top + 8`. A number sets all four sides (on native left/right
   * define the width); use the object form to move one edge without resizing
   * the toast.
   * @default 16
   */
  offset?: number | { top?: number; right?: number; bottom?: number; left?: number }
  /**
   * Hotkey to focus viewport
   */
  hotkey?: string[]
  /**
   * Aria label
   * @default 'Notifications'
   */
  label?: string
  /**
   * Portal to root
   * @default true
   */
  portalToRoot?: boolean
  /**
   * z-index for the portal container when portalToRoot is true
   * @default Number.MAX_SAFE_INTEGER
   */
  portalZIndex?: number
}

const ToastViewport = createStyledHOC(
  ToastViewportFrame,
  function ToastViewport(props: ToastViewportProps, ref) {
    const {
      offset = VIEWPORT_OFFSET,
      hotkey = DEFAULT_HOTKEY,
      label = 'Notifications',
      portalToRoot = true,
      portalZIndex = Number.MAX_SAFE_INTEGER,
      children,
      ...rest
    } = props

    const ctx = useToastContext('Toast.Viewport')
    const listRef = React.useRef<TamaguiElement>(null)
    const hoverTimeoutRef = React.useRef<ReturnType<typeof setTimeout> | null>(null)
    const hoverCooldownRef = React.useRef(false)
    const deferredCollapseRef = React.useRef<ReturnType<typeof setTimeout> | null>(null)
    const mouseInsideRef = React.useRef(false)

    const [yPosition, xPosition] = ctx.position.split('-') as [
      'top' | 'bottom',
      'left' | 'center' | 'right',
    ]

    // placement: the viewport edge sits at the `safe` style value
    // (setup-safe-area on native, env(safe-area-inset-*) on web) and the
    // offset stays breathing room past it via margin. one path for both
    // platforms — no provider-insets plumbing here.
    const defaultOffset = typeof offset === 'number' ? offset : VIEWPORT_OFFSET
    const offsetObj =
      typeof offset === 'object'
        ? offset
        : {
            top: defaultOffset,
            right: defaultOffset,
            bottom: defaultOffset,
            left: defaultOffset,
          }

    // a number sets all four sides — on native left/right define the width,
    // so carrying a safe-area top in a number squeezes the toast into a
    // narrow column; use the object form to move one edge.
    const edgeProps =
      yPosition === 'top'
        ? { top: 'safe' as const, marginTop: offsetObj.top ?? defaultOffset }
        : { bottom: 'safe' as const, marginBottom: offsetObj.bottom ?? defaultOffset }

    const sideProps = isWeb
      ? xPosition === 'left'
        ? { left: 'safe' as const, marginLeft: offsetObj.left ?? defaultOffset }
        : xPosition === 'right'
          ? { right: 'safe' as const, marginRight: offsetObj.right ?? defaultOffset }
          : null
      : // native: always set both left + right so viewport fills screen
        // (no fixed width on native — left/right offsets define the width)
        {
          left: 'safe' as const,
          marginLeft: offsetObj.left ?? defaultOffset,
          right: 'safe' as const,
          marginRight: offsetObj.right ?? defaultOffset,
        }

    // web center keeps its 50% + translate centering (margins would uncenter it)
    const centerStyle =
      isWeb && xPosition === 'center'
        ? { left: '50%', transform: 'translateX(-50%)' }
        : null

    // hotkey
    React.useEffect(() => {
      if (!isWeb) return
      const handleKeyDown = (event: KeyboardEvent) => {
        const isHotkeyPressed =
          hotkey.length > 0 &&
          hotkey.every((key) => (event as any)[key] || event.code === key)
        if (isHotkeyPressed) {
          ctx.setExpanded(true)
          ;(listRef.current as HTMLElement)?.focus()
        }
        // Escape is handled by individual toast items via onKeyDown
        // which dismisses the focused toast with cooldown (keeps stack expanded)
      }
      document.addEventListener('keydown', handleKeyDown)
      return () => document.removeEventListener('keydown', handleKeyDown)
    }, [hotkey])

    // Toast items are absolutely positioned, so without an explicit height the
  // viewport collapses to minHeight and Android clips the accessibility
  // bounds of the toasts inside it. Size it to the visible stack instead.
  const visibleCount = Math.min(ctx.toasts.length, ctx.visibleToasts)
  const frontHeight = ctx.toasts[0] ? ctx.heights[ctx.toasts[0].id] : undefined
  const viewportHeight = ctx.expanded
    ? isWeb
      ? ctx.toasts
          .slice(0, visibleCount)
          .reduce(
            (sum, toast, index) =>
              sum + (ctx.heights[toast.id] ?? ctx.toastHeight) + (index > 0 ? ctx.gap : 0),
            0
          )
      : visibleCount * ctx.toastHeight + Math.max(0, visibleCount - 1) * ctx.gap
    : (frontHeight ?? ctx.toastHeight)

  if (ctx.toasts.length === 0) return null

    const hotkeyLabel = hotkey.join('+').replace(/Key/g, '').replace(/Digit/g, '')

    // the toast has no theme of its own. the portal re-establishes the theme
    // it was mounted in at the root, and that is the theme toasts render in.
    const content = (
      <ToastViewportFrame
        ref={listRef}
        aria-label={`${label} ${hotkeyLabel}`}
        tabIndex={-1}
        aria-live="polite"
        {...edgeProps}
        {...sideProps}
        {...(centerStyle ? { style: centerStyle } : null)}
        data-y-position={yPosition}
        data-x-position={xPosition}
        {...(isWeb
          ? {
              onMouseEnter: () => {
                mouseInsideRef.current = true
                if (deferredCollapseRef.current) {
                  clearTimeout(deferredCollapseRef.current)
                  deferredCollapseRef.current = null
                }
                if (
                  ctx.toasts.length > 1 &&
                  !ctx.interacting &&
                  !hoverCooldownRef.current
                ) {
                  hoverTimeoutRef.current = setTimeout(() => ctx.setExpanded(true), 50)
                }
              },
              onMouseLeave: () => {
                mouseInsideRef.current = false
                if (hoverTimeoutRef.current) {
                  clearTimeout(hoverTimeoutRef.current)
                  hoverTimeoutRef.current = null
                }
                if (!ctx.interacting && !ctx.isInDismissCooldown()) {
                  ctx.setExpanded(false)
                } else if (ctx.isInDismissCooldown()) {
                  // During dismiss cooldown, defer collapse until well after
                  // the exit animation completes to prevent mid-animation bounce.
                  // The cooldown is 800ms, spring exit is ~500ms — 1200ms covers both.
                  if (deferredCollapseRef.current) {
                    clearTimeout(deferredCollapseRef.current)
                  }
                  deferredCollapseRef.current = setTimeout(() => {
                    deferredCollapseRef.current = null
                    if (!mouseInsideRef.current) {
                      ctx.setExpanded(false)
                    }
                  }, 1200)
                }
              },
              onPointerDown: () => {
                if (hoverTimeoutRef.current) {
                  clearTimeout(hoverTimeoutRef.current)
                  hoverTimeoutRef.current = null
                }
                ctx.setInteracting(true)
              },
              onPointerUp: () => ctx.setInteracting(false),
              onPointerCancel: () => ctx.setInteracting(false),
            }
          : {
              onPress: () => {
                if (ctx.toasts.length > 1) {
                  ctx.setExpanded((prev) => !prev)
                }
              },
            })}
        {...(isWeb && {
          onFocus: (event: React.FocusEvent) => {
            // keyboard focus entered — expand stack and pause timers
            if (
              !(event.currentTarget as HTMLElement).contains(
                event.relatedTarget as HTMLElement
              )
            ) {
              if (ctx.toasts.length > 1) {
                ctx.setExpanded(true)
              }
              ctx.setInteracting(true)
            }
          },
          onBlur: (event: React.FocusEvent) => {
            // focus left the toaster — collapse and resume timers
            if (
              !(event.currentTarget as HTMLElement).contains(
                event.relatedTarget as HTMLElement
              )
            ) {
              ctx.setInteracting(false)
              if (!ctx.isInDismissCooldown()) {
                ctx.setExpanded(false)
              }
            }
          },
        })}
        {...rest}
      >
        {children}
      </ToastViewportFrame>
    )

    if (portalToRoot) {
      return (
        <Portal zIndex={portalZIndex}>
          <ToastContext.Provider {...ctx}>{content}</ToastContext.Provider>
        </Portal>
      )
    }

    return content
  }
)

/* -------------------------------------------------------------------------------------------------
 * ToastList - handles iteration and AnimatePresence
 * -----------------------------------------------------------------------------------------------*/

export interface ToastItemRenderProps {
  toast: ToastT
  index: number
  handleClose: () => void
}

export interface ToastListProps {
  /**
   * Custom render function for each toast item
   */
  renderItem?: (props: ToastItemRenderProps) => React.ReactNode
}

function ToastList({ renderItem }: ToastListProps) {
  const ctx = useToastContext('Toast.List')

  // render all toasts — hidden ones have opacity 0 but stay mounted
  // so they smoothly transition when visible toasts are dismissed
  const maxRender = ctx.toasts.length

  return (
    <AnimatePresence>
      {ctx.toasts.slice(0, maxRender).map((toast, index) => {
        const handleClose = () => {
          if (toast.dismissible === false) return
          toast.onDismiss?.(toast)
          ctx.removeToast(toast)
        }

        const itemContextValue: ToastItemContextValue = {
          toast,
          handleClose,
        }

        if (!renderItem) {
          return (
            <ToastItemContext.Provider key={toast.id} value={itemContextValue}>
              <ToastItemInner toast={toast} index={index}>
                <DefaultToastContent toast={toast} />
              </ToastItemInner>
            </ToastItemContext.Provider>
          )
        }

        return (
          <ToastItemContext.Provider key={toast.id} value={itemContextValue}>
            {renderItem({ toast, index, handleClose })}
          </ToastItemContext.Provider>
        )
      })}
    </AnimatePresence>
  )
}

/* -------------------------------------------------------------------------------------------------
 * DefaultToastContent - default rendering for toast items
 * -----------------------------------------------------------------------------------------------*/

function DefaultToastContent({ toast }: { toast: ToastT }) {
  const ctx = useToastContext('Toast.Item')
  const { handleClose } = useToastItemContext()
  const toastType = toast.type ?? 'default'
  const dismissible = toast.dismissible !== false

  const title = typeof toast.title === 'function' ? toast.title() : toast.title
  const description =
    typeof toast.description === 'function' ? toast.description() : toast.description

  return (
    <XStack alignItems="flex-start" gap="3">
      <ToastIcon />

      <YStack flex={1} gap="1">
        {title && <ToastTitle>{title}</ToastTitle>}
        {description && <ToastDescription>{description}</ToastDescription>}

        {(toast.action || toast.cancel) && (
          <XStack gap="2" marginTop="2">
            {toast.cancel && (
              <ToastActionFrame
                onPress={(e: any) => {
                  toast.cancel?.onClick?.(e)
                  handleClose()
                }}
              >
                <SizableText size="2">{toast.cancel.label}</SizableText>
              </ToastActionFrame>
            )}
            {toast.action && (
              <ToastActionFrame
                onPress={(e: any) => {
                  toast.action?.onClick?.(e)
                  if (!(e as any).defaultPrevented) {
                    handleClose()
                  }
                }}
              >
                <SizableText size="2">{toast.action.label}</SizableText>
              </ToastActionFrame>
            )}
          </XStack>
        )}
      </YStack>

      {ctx.closeButton && dismissible && <ToastClose />}
    </XStack>
  )
}

/* ToastPositionWrapper, ToastItemFrame imported from ./ToastItemFrame */

/* -------------------------------------------------------------------------------------------------
 * DragWrapper - handles drag gestures with proper event handling
 * -----------------------------------------------------------------------------------------------*/

interface DragWrapperProps {
  animatedStyle: any
  gestureHandlers: any
  gesture: any
  AnimatedView: any
  dragRef: React.RefObject<HTMLDivElement | null>
  children: React.ReactNode
}

function DragWrapper({
  animatedStyle,
  gestureHandlers,
  gesture,
  AnimatedView,
  dragRef,
  children,
}: DragWrapperProps) {
  if (isWeb) {
    return (
      <div
        ref={dragRef}
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          userSelect: 'none',
          WebkitUserSelect: 'none',
          touchAction: 'none',
          cursor: 'default',
        }}
        {...gestureHandlers}
      >
        {children}
      </div>
    )
  }

  // when RNGH gesture is available, wrap with GestureDetector + plain View
  // (GestureDetector needs a native View to attach handlers to)
  if (gesture) {
    const gh = getGestureHandler()
    const GestureDetector = gh.state.GestureDetector
    if (GestureDetector) {
      return (
        <GestureDetector gesture={gesture}>
          <View style={{ flex: 1 }} {...({ collapsable: false } as any)}>
            <AnimatedView style={[{ flex: 1 }, animatedStyle]}>{children}</AnimatedView>
          </View>
        </GestureDetector>
      )
    }
  }

  // fallback: PanResponder handlers
  return (
    <AnimatedView style={[{ flex: 1 }, animatedStyle]} {...gestureHandlers}>
      {children}
    </AnimatedView>
  )
}

/* -------------------------------------------------------------------------------------------------
 * ToastItem (the wrapper with stacking/drag)
 * -----------------------------------------------------------------------------------------------*/

export type ToastItemProps = GetProps<typeof ToastItemFrame> & {
  toast: ToastT
  index: number
  children: React.ReactNode
}

const ToastItemInner = createStyledHOC(
  ToastItemFrame,
  function ToastItem(props: ToastItemProps, ref) {
    const { toast, index, children, ...rest } = props
    const ctx = useToastContext('Toast.Item')

    const [mounted, setMounted] = React.useState(false)
    const [removed, setRemoved] = React.useState(false)
    const [swipeOut, setSwipeOut] = React.useState(false)
    // Freeze the Y offset when dismiss starts so the exiting toast doesn't jump
    // as other toasts rebalance
    const [offsetBeforeRemove, setOffsetBeforeRemove] = React.useState(0)
    // Freeze stackY at swipe time — context re-renders recalculate stackY
    // but the exiting toast should stay at its pre-removal position
    const swipeExitYRef = React.useRef<number | null>(null)

    const closeTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null)
    const closeTimerStartRef = React.useRef(0)
    const lastPauseTimeRef = React.useRef(0)
    const remainingTimeRef = React.useRef(toast.duration ?? ctx.duration)

    const isFront = index === 0
    const isVisible = index < ctx.visibleToasts
    const toastType = toast.type ?? 'default'
    const dismissible = toast.dismissible !== false
    const duration = toast.duration ?? ctx.duration

    const [yPosition] = ctx.position.split('-') as ['top' | 'bottom', string]
    const isTop = yPosition === 'top'

    // web: dynamic heights (CSS transitions run off main thread, no FPS concern)
    // native: fixed height (avoids React state re-render cascade on JS thread)
    const expandedOffset = isWeb
      ? (() => {
          let totalHeight = 0
          let activeCount = 0
          for (let i = 0; i < index; i++) {
            const toastId = ctx.toasts[i]?.id
            if (toastId == null) continue
            const h = ctx.heights[toastId]
            if (h === 0) continue
            totalHeight += h ?? ctx.toastHeight
            activeCount++
          }
          return totalHeight + activeCount * ctx.gap
        })()
      : index * (ctx.toastHeight + ctx.gap)

    // Refs for stable access in callbacks — avoids putting expandedOffset/expanded
    // in deps which would cause timer restarts on every height measurement
    const expandedOffsetRef = React.useRef(expandedOffset)
    expandedOffsetRef.current = expandedOffset
    const isExpandedRef = React.useRef(ctx.expanded)
    isExpandedRef.current = ctx.expanded

    // timer — no height-zeroing needed here because auto-dismiss only fires
    // when not expanded/interacting (timer is paused during hover)
    const startTimer = React.useCallback(() => {
      if (duration === Number.POSITIVE_INFINITY || toastType === 'loading') return
      closeTimerStartRef.current = Date.now()
      closeTimerRef.current = setTimeout(() => {
        toast.onAutoClose?.(toast)
        setRemoved(true)
        setTimeout(() => ctx.removeToast(toast), TIME_BEFORE_UNMOUNT)
      }, remainingTimeRef.current)
    }, [duration, toastType, toast, ctx.removeToast])

    const pauseTimer = useEvent(() => {
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current)
      }
      if (lastPauseTimeRef.current < closeTimerStartRef.current) {
        const elapsed = Date.now() - closeTimerStartRef.current
        remainingTimeRef.current = Math.max(0, remainingTimeRef.current - elapsed)
      }
      lastPauseTimeRef.current = Date.now()
    })

    const resumeTimer = useEvent(() => {
      if (ctx.expanded || ctx.interacting) return
      remainingTimeRef.current = duration
      startTimer()
    })

    React.useEffect(() => {
      setMounted(true)
    }, [])

    // handle deletion — only zero height when expanded (Sonner rebalance).
    // a toast re-created with the same id while it is exiting comes back with
    // delete cleared: cancel the pending unmount and show it again.
    React.useEffect(() => {
      if (!toast.delete) {
        setRemoved(false)
        return
      }
      setRemoved(true)
      if (isExpandedRef.current) {
        setOffsetBeforeRemove(expandedOffsetRef.current)
      }
      const timer = setTimeout(() => ctx.removeToast(toast), TIME_BEFORE_UNMOUNT)
      return () => clearTimeout(timer)
    }, [toast.delete, toast, ctx.removeToast])

    React.useEffect(() => {
      // all toasts have independent timers (same as Sonner)
      // stagger comes from creation time differences
      if (ctx.expanded || ctx.interacting) {
        pauseTimer()
      } else {
        startTimer()
      }
      return () => {
        if (closeTimerRef.current) clearTimeout(closeTimerRef.current)
      }
    }, [ctx.expanded, ctx.interacting, startTimer])

    // reset remaining time when duration changes
    React.useEffect(() => {
      remainingTimeRef.current = duration
    }, [duration])

    // animations
    const {
      setDragOffset,
      springBack,
      animateOut,
      animatedStyle,
      AnimatedView,
      dragRef,
    } = useToastAnimations({
      reducedMotion: ctx.reducedMotion,
    })

    const { isDragging, gestureHandlers, gesture } = useAnimatedDragGesture({
      direction: ctx.swipeDirection,
      threshold: ctx.swipeThreshold,
      disabled: !dismissible || toastType === 'loading',
      expanded: ctx.expanded,
      onDragStart: pauseTimer,
      onDragMove: setDragOffset,
      onDismiss: (exitDirection, velocity) => {
        // Trigger cooldown to prevent collapse while stack rebalances
        ctx.triggerDismissCooldown()
        setSwipeOut(true)
        toast.onDismiss?.(toast)
        // freeze stackY at swipe time — after removeToast, context re-renders
        // recalculate expandedOffset with the wrong toast array
        swipeExitYRef.current = isExpandedRef.current
          ? isTop
            ? expandedOffsetRef.current
            : -expandedOffsetRef.current
          : isFront
            ? 0
            : isTop
              ? ctx.gap * index
              : -ctx.gap * index
        setRemoved(true)
        ctx.removeToast(toast)
        animateOut(exitDirection, velocity)
      },
      onCancel: () => {
        springBack(() => {
          resumeTimer()
        })
      },
    })

    // measure height. web measures every toast for the expanded offsets; native
    // expands at the fixed toastHeight pitch, so it only measures the front toast,
    // which the collapsed stack sizes the cards behind it to
    const handleLayout = React.useCallback(
      (event: any) => {
        if (removed) return
        if ((!isWeb || !ctx.expanded) && index !== 0) return
        const { height } = event.nativeEvent.layout
        ctx.setToastHeight(toast.id, height)
      },
      [toast.id, ctx.setToastHeight, index, ctx.expanded, removed]
    )

    // remove height on unmount
    React.useEffect(() => {
      return () => {
        ctx.removeToastHeight(toast.id)
      }
    }, [toast.id, ctx.removeToastHeight])

    const handleClose = React.useCallback(() => {
      if (!dismissible) return
      ctx.triggerDismissCooldown()
      toast.onDismiss?.(toast)
      setRemoved(true)
      if (isExpandedRef.current) {
        setOffsetBeforeRemove(expandedOffsetRef.current)
      }
      setTimeout(() => ctx.removeToast(toast), TIME_BEFORE_UNMOUNT)
    }, [dismissible, toast, ctx.removeToast, ctx.triggerDismissCooldown])

    const itemContextValue = React.useMemo<ToastItemContextValue>(
      () => ({ toast, handleClose }),
      [toast, handleClose]
    )

    // front toast height for collapsed stacking
    let frontToastHeight = -1
    for (const t of ctx.toasts) {
      const h = ctx.heights[t.id]
      if (h != null && h > 0) {
        frontToastHeight = h
        break
      }
    }

    const stackScale = !ctx.expanded && !isFront ? 1 - index * 0.05 : 1

    // When removed, freeze Y at the saved offset so the exiting toast doesn't jump
    // as other toasts rebalance (Sonner: --offset uses offsetBeforeRemove when removed)
    const activeExpandedOffset = removed ? offsetBeforeRemove : expandedOffset

    const stackY = ctx.expanded
      ? isTop
        ? activeExpandedOffset
        : -activeExpandedOffset
      : isFront
        ? 0
        : isTop
          ? ctx.gap * index
          : -ctx.gap * index

    const computedOpacity = removed && !swipeOut ? 0 : index >= ctx.visibleToasts ? 0 : 1
    const computedZIndex = removed ? 0 : ctx.visibleToasts - index + 1
    // collapsed, the cards behind the front toast take its height, so a taller
    // toast never hangs out below the stack. web also pins the measured height
    // while expanded for smooth expand/collapse transitions
    const collapsedHeight =
      !isFront && frontToastHeight > 0 ? frontToastHeight : undefined
    const computedHeight = ctx.expanded
      ? isWeb
        ? ctx.heights[toast.id] || undefined
        : undefined
      : collapsedHeight
    const computedPointerEvents = index >= ctx.visibleToasts ? 'none' : 'auto'

    // gap filler for hover stability
    const gapFillerHeight = ctx.expanded ? ctx.gap + 1 : 0

    // data attributes
    const dataAttributes = {
      'data-mounted': mounted ? 'true' : 'false',
      'data-removed': removed ? 'true' : 'false',
      'data-swipe-out': swipeOut ? 'true' : 'false',
      'data-visible': isVisible ? 'true' : 'false',
      'data-front': isFront ? 'true' : 'false',
      'data-index': String(index),
      'data-type': toastType,
      'data-expanded': ctx.expanded ? 'true' : 'false',
    }

    return (
      <ToastPositionWrapper
        ref={ref}
        testID={rest.testID}
        {...dataAttributes}
        transition={
          isDragging || ctx.reducedMotion
            ? undefined
            : {
                duration: removed ? 200 : 400,
                // height only collapses the stack on web; native relayouts
                properties: isWeb ? 'transform, opacity, height' : 'transform, opacity',
              }
        }
        y={
          ctx.reducedMotion
            ? stackY
            : // every value needs an explicit `px` — a bare number inside a
              // transition string is a string, so `-14` would resolve as the
              // space token `-14` (= -56px) instead of -14 pixels
              `${stackY}px enter:${isTop ? -80 : 80}px exit:${
                swipeOut ? (swipeExitYRef.current ?? stackY) : stackY
              }px`
        }
        scale={stackScale}
        opacity={`${computedOpacity} enter:0 exit:0`}
        zIndex={computedZIndex}
        height={computedHeight}
        overflow="visible"
        pointerEvents={computedPointerEvents as any}
        top={isTop ? 0 : undefined}
        bottom={isTop ? undefined : 0}
        {...(!isFront && {
          style: { transformOrigin: isTop ? 'top center' : 'bottom center' },
        })}
      >
        <DragWrapper
          animatedStyle={animatedStyle}
          gestureHandlers={gestureHandlers}
          gesture={gesture}
          AnimatedView={AnimatedView}
          dragRef={dragRef}
        >
          <ToastItemFrame
            role="status"
            aria-live="polite"
            aria-atomic
            tabIndex={0}
            onLayout={handleLayout}
            {...(isWeb && {
              onKeyDown: (event: React.KeyboardEvent) => {
                if (event.key === 'Escape' && dismissible) {
                  // move focus to the next toast before dismissing
                  const current = event.currentTarget as HTMLElement
                  const container = current.closest('[aria-label]') as HTMLElement
                  if (container) {
                    const focusables = container.querySelectorAll('[tabindex="0"]')
                    const arr = Array.from(focusables)
                    const idx = arr.indexOf(current)
                    const next = arr[idx + 1] || arr[idx - 1]
                    ;(next as HTMLElement)?.focus()
                  }
                  handleClose()
                }
              },
            })}
            // native stacks in a column, so a card sized to the front toast only
            // shrinks to that height when it fills it (web stretches in its row)
            {...(!isWeb && computedHeight != null && { flex: 1 })}
            {...rest}
          >
            {/* gap filler to prevent hover flicker */}
            {ctx.expanded && gapFillerHeight > 0 && (
              <View
                position="absolute"
                left={0}
                right={0}
                height={gapFillerHeight}
                pointerEvents="auto"
                {...(isTop ? { top: '100%' } : { bottom: '100%' })}
              />
            )}
            <ToastItemContext.Provider value={itemContextValue}>
              {children}
            </ToastItemContext.Provider>
          </ToastItemFrame>
        </DragWrapper>
      </ToastPositionWrapper>
    )
  }
)

/* -------------------------------------------------------------------------------------------------
 * ToastTitle
 * -----------------------------------------------------------------------------------------------*/

// Structural (unstyled) — text color/weight/size live in the tamagui skin
// (code/ui/tamagui/src/components/Toast.tsx).
const ToastTitle = styled(SizableText, {
  displayName: 'ToastTitle',
})

/* -------------------------------------------------------------------------------------------------
 * ToastDescription
 * -----------------------------------------------------------------------------------------------*/

// Structural (unstyled) — text color/size live in the tamagui skin.
const ToastDescription = styled(SizableText, {
  displayName: 'ToastDescription',
})

/* -------------------------------------------------------------------------------------------------
 * ToastClose - auto-wired to dismiss current toast
 * -----------------------------------------------------------------------------------------------*/

const ToastClose = createStyledHOC(ToastCloseFrame, function ToastClose(props, ref) {
  // try to get handleClose from context, but allow manual override
  let handleClose: (() => void) | undefined
  try {
    const itemCtx = useToastItemContext()
    handleClose = itemCtx.handleClose
  } catch {
    // not inside a Toast.Item context, require manual onPress
  }

  const ctx = useToastContext('Toast.Close')

  return (
    <ToastCloseFrame ref={ref} aria-label="Close toast" onPress={handleClose} {...props}>
      {props.children ?? ctx.icons?.close ?? <DefaultCloseIcon />}
    </ToastCloseFrame>
  )
})

/* -------------------------------------------------------------------------------------------------
 * ToastAction
 * -----------------------------------------------------------------------------------------------*/

const ToastAction = createStyledHOC(ToastActionFrame, function ToastAction(props, ref) {
  return <ToastActionFrame ref={ref} {...props} />
})

/* -------------------------------------------------------------------------------------------------
 * ToastIcon - renders icon based on toast type
 * -----------------------------------------------------------------------------------------------*/

function ToastIcon(props: { children?: React.ReactNode }) {
  const ctx = useToastContext('Toast.Icon')
  let toast: ToastT | undefined

  try {
    const itemCtx = useToastItemContext()
    toast = itemCtx.toast
  } catch {
    // not inside a Toast.Item context
    return null
  }

  if (!toast) return null

  // if custom icon provided on toast, use it
  if (toast.icon !== undefined) {
    return (
      <View flexShrink={0} marginTop="0-5">
        {toast.icon}
      </View>
    )
  }

  const toastType = toast.type ?? 'default'

  // only show icons if explicitly provided via icons prop (no built-in defaults)
  const icon = ctx.icons?.[toastType] ?? null
  if (!icon) return null

  return (
    <View flexShrink={0} marginTop="0-5">
      {icon}
    </View>
  )
}

/* -------------------------------------------------------------------------------------------------
 * useToasts hook for rendering
 * -----------------------------------------------------------------------------------------------*/

export function useToasts() {
  const ctx = useToastContext('useToasts')
  return {
    toasts: ctx.toasts,
    expanded: ctx.expanded,
    position: ctx.position,
    closeButton: ctx.closeButton,
  }
}

/* -------------------------------------------------------------------------------------------------
 * useToastItem hook for accessing current toast in custom content
 * -----------------------------------------------------------------------------------------------*/

export function useToastItem() {
  return useToastItemContext()
}

/* -------------------------------------------------------------------------------------------------
 * Export
 * -----------------------------------------------------------------------------------------------*/

ToastRoot.displayName = 'Toast'

export const Toast = withStaticProperties(ToastRoot, {
  Viewport: ToastViewport,
  List: ToastList,
  Item: ToastItemInner,
  Title: ToastTitle,
  Description: ToastDescription,
  Close: ToastClose,
  Action: ToastAction,
  Icon: ToastIcon,
})

export type { ToastT, ExternalToast }
