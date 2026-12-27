import { useComposedRefs } from '@tamagui/compose-refs'
import { isWeb } from '@tamagui/constants'
import { registerFocusable } from '@tamagui/focusable'
import { composeEventHandlers } from '@tamagui/helpers'
import { useLabelContext } from '@tamagui/label'
import { useControllableState } from '@tamagui/use-controllable-state'
import type { ViewProps } from '@tamagui/web'
import type { ReactElement } from 'react'
import { useContext, useEffect, useRef, useState } from 'react'
import type { GestureResponderEvent, PressableProps } from '@tamagui/react-native-types'
import { BubbleInput } from './BubbleInput'
import { getState } from './utils'

interface UseRadioGroupParams {
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  required?: boolean
  disabled?: boolean
  name?: string
  native?: boolean
  accentColor?: string
  orientation: 'horizontal' | 'vertical'
  ref?: React.Ref<ReactElement>
}
export function useRadioGroup(params: UseRadioGroupParams) {
  const {
    value: valueProp,
    onValueChange,
    defaultValue,
    required,
    disabled,
    name,
    native,
    accentColor,
    orientation,
    ref,
  } = params
  const arrowNavigation = useRef(false)
  const [value, setValue] = useControllableState({
    prop: valueProp,
    defaultProp: defaultValue!,
    onChange: onValueChange,
  })

  return {
    providerValue: {
      arrowNavigation,
      value,
      onChange: setValue,
      required,
      disabled,
      name,
      native,
      accentColor,
    },
    frameAttrs: {
      role: 'radiogroup' as any,
      'aria-orientation': orientation,
      'data-disabled': disabled ? '' : undefined,
    },
    rovingFocusGroupAttrs: {
      orientation,
      loop: true,
      ...(isWeb && {
        onKeyDown(event: RadioEvent<'onKeyDown'>) {
          if (!event.defaultPrevented || !ARROW_KEYS.includes(event.nativeEvent.key)) {
            return
          }
          // Roving focus queues the move on the item before this event reaches the group.
          // Keep its intent through the move even if keyup arrives first.
          arrowNavigation.current = true
          setTimeout(() => {
            arrowNavigation.current = false
          })
        },
      }),
    },
  }
}

interface UseRadioItemParams {
  radioGroupContext: React.Context<RadioGroupContextValue>
  value: string
  id?: string
  labelledBy?: string
  disabled?: boolean
  ref?: any
  onPress?: ViewProps['onPress']
  onKeyDown?: ViewProps['onKeyDown']
  onFocus?: ViewProps['onFocus']
}

export type RadioGroupContextValue = {
  arrowNavigation?: React.RefObject<boolean>
  value?: string
  disabled?: boolean
  required?: boolean
  onChange?: (value: string) => void
  name?: string
  native?: boolean
  accentColor?: string
}

const ARROW_KEYS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']

type RadioEvent<K extends 'onKeyDown' | 'onFocus'> =
  | Parameters<NonNullable<ViewProps[K]>>[0]
  | Parameters<NonNullable<PressableProps[K]>>[0]

export const useRadioGroupItem = (params: UseRadioItemParams) => {
  const {
    radioGroupContext,
    value,
    labelledBy: ariaLabelledby,
    disabled: itemDisabled,
    ref: refProp,
    id,
    onPress,
    onKeyDown,
    onFocus,
  } = params
  const {
    arrowNavigation,
    value: groupValue,
    disabled,
    required,
    onChange,
    name,
    native,
    accentColor,
  } = useContext(radioGroupContext)

  const [button, setButton] = useState<HTMLButtonElement | null>(null)
  const hasConsumerStoppedPropagationRef = useRef(false)
  const ref = useRef<any>(null)
  const composedRefs = useComposedRefs(refProp, setButton as any, ref)

  const isFormControl = isWeb ? (button ? Boolean(button.closest('form')) : true) : false

  const checked = groupValue === value

  const labelId = useLabelContext(button)
  const labelledBy = ariaLabelledby || labelId

  if (process.env.TAMAGUI_TARGET === 'native') {
    useEffect(() => {
      if (!id) return
      if (disabled) return

      return registerFocusable(id, {
        focusAndSelect: () => {
          onChange?.(value)
        },
        focus: () => {},
      })
    }, [id, value, disabled])
  }

  const isDisabled = disabled || itemDisabled

  return {
    providerValue: {
      checked,
    },
    checked,
    isFormControl,
    bubbleInput: (
      <BubbleInput
        isHidden={!native}
        control={button}
        bubbles={!hasConsumerStoppedPropagationRef.current}
        name={name}
        value={value}
        checked={checked}
        required={required}
        disabled={isDisabled}
        {...(isWeb &&
          native && {
            accentColor,
            id,
          })}
      />
    ),
    native,
    frameAttrs: {
      'data-state': getState(checked),
      'data-disabled': isDisabled ? '' : undefined,
      role: 'radio' as any,
      'aria-labelledby': labelledBy,
      'aria-checked': checked,
      'aria-required': required,
      disabled: isDisabled,
      ref: composedRefs,
      ...(isWeb && {
        type: 'button',
        value: value,
      }),
      id,
      onPress: composeEventHandlers(onPress, (event: GestureResponderEvent) => {
        if (!checked) {
          onChange?.(value)
        }

        if (isFormControl) {
          hasConsumerStoppedPropagationRef.current = event.isPropagationStopped()
          // if radio is in a form, stop propagation from the button so that we only propagate
          // one click event (from the input). We propagate changes from an input so that native
          // form validation works and form events reflect radio updates.
          if (!hasConsumerStoppedPropagationRef.current) event.stopPropagation()
        }
      }),
      ...(isWeb && {
        onKeyDown: composeEventHandlers(
          (event: RadioEvent<'onKeyDown'>) => {
            if ('key' in event) onKeyDown?.(event)
          },
          (event) => {
            // react-native-web and native expose the key on nativeEvent.
            const { key } = event.nativeEvent
            if (key === 'Enter' || key === ' ') {
              if (!checked) {
                onChange?.(value)
              }
            }
          }
        ),
        onFocus: composeEventHandlers(
          (event: RadioEvent<'onFocus'>) => {
            if ('relatedTarget' in event) onFocus?.(event)
          },
          () => {
            /**
             * Our `RovingFocusGroup` will focus the radio when navigating with arrow keys
             * and we need to "check" it in that case. We click it to "check" it (instead
             * of updating `context.value`) so that the radio change event fires.
             */
            if (arrowNavigation?.current) {
              arrowNavigation.current = false
              ;(ref.current as HTMLButtonElement)?.click()
            }
          }
        ),
      }),
    },
    rovingFocusGroupAttrs: {
      asChild: 'except-style' as const,
      tabIndex: isDisabled ? -1 : 0,
      active: checked,
    },
  }
}

export type RadioGroupItemContextValue = {
  checked: boolean
  disabled?: boolean
}

type UseRadioGroupItemIndicatorParams = {
  radioGroupItemContext: React.Context<RadioGroupItemContextValue>
  disabled?: boolean
}
export function useRadioGroupItemIndicator(params: UseRadioGroupItemIndicatorParams) {
  const { radioGroupItemContext, disabled, ...rest } = params
  const { checked } = useContext(radioGroupItemContext)

  return {
    checked,
    'data-state': getState(checked),
    'data-disabled': disabled ? '' : undefined,
    ...rest,
  }
}
