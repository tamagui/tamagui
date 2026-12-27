import type { GetProps, StylePiece } from '@tamagui/core'
import { createStyledHOC, isWeb, styled, View, withStaticProperties } from '@tamagui/core'
import type {
  RadioGroupContextValue,
  RadioGroupItemContextValue,
} from '@tamagui/radio-headless'
import {
  useRadioGroup,
  useRadioGroupItem,
  useRadioGroupItemIndicator,
} from '@tamagui/radio-headless'
import { RovingFocusGroup } from '@tamagui/roving-focus'
import React from 'react'

const RADIO_GROUP_ITEM_NAME = 'RadioGroupItem'

export const RadioGroupItemFrame = styled(View, {
  displayName: RADIO_GROUP_ITEM_NAME,
  render: 'button',
  alignItems: 'center',
  justifyContent: 'center',

  variants: {
    disabled: {
      true: {
        pointerEvents: 'none',
        userSelect: 'none',
      },
    },
  } as const,
})

const RADIO_GROUP_INDICATOR_NAME = 'RadioGroupIndicator'

export const RadioGroupIndicatorFrame = styled(View, {
  displayName: RADIO_GROUP_INDICATOR_NAME,
})

const RADIO_GROUP_NAME = 'RadioGroup'

export const RadioGroupFrame = styled(View, {
  displayName: RADIO_GROUP_NAME,

  variants: {
    orientation: {
      horizontal: {
        flexDirection: 'row',
      },
      vertical: {
        flexDirection: 'column',
      },
    },
  } as const,
})

type RadioGroupIndicatorExtraProps = {
  forceMount?: boolean
}

export type RadioGroupIndicatorProps = GetProps<typeof RadioGroupIndicatorFrame> &
  RadioGroupIndicatorExtraProps

export const RadioGroupContext = React.createContext<RadioGroupContextValue>({})
export const RadioGroupItemContext = React.createContext<RadioGroupItemContextValue>({
  checked: false,
  disabled: false,
})

type RadioGroupItemExtraProps = {
  value: string
  id?: string
  labelledBy?: string
  disabled?: boolean
  activeStyle?: StylePiece
  activeTheme?: string | null
}

export type RadioGroupItemProps = GetProps<typeof RadioGroupItemFrame> &
  RadioGroupItemExtraProps

type RadioGroupExtraProps = {
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  required?: boolean
  disabled?: boolean
  name?: string
  native?: boolean
  accentColor?: string
}

export type RadioGroupProps = GetProps<typeof RadioGroupFrame> & RadioGroupExtraProps

const RadioGroupComponent = createStyledHOC(
  RadioGroupFrame,
  (propsIn: RadioGroupExtraProps, ref) => {
    const props: RadioGroupProps = propsIn
    const {
      value,
      defaultValue,
      onValueChange,
      required = false,
      disabled = false,
      name,
      native,
      accentColor,
      orientation = 'vertical',
      ...rest
    } = props

    const { providerValue, frameAttrs, rovingFocusGroupAttrs } = useRadioGroup({
      // roving focus needs one concrete axis; a conditional flat value
      // (clause string or object) can't drive it, so non-literals fall back
      orientation: orientation === 'horizontal' ? 'horizontal' : 'vertical',
      name,
      defaultValue,
      value,
      onValueChange,
      required,
      disabled,
      native,
      accentColor,
    })

    return (
      <RadioGroupContext.Provider value={providerValue}>
        <RovingFocusGroup {...rovingFocusGroupAttrs}>
          <RadioGroupFrame {...frameAttrs} ref={ref} {...rest} />
        </RovingFocusGroup>
      </RadioGroupContext.Provider>
    )
  }
)

const RadioGroupItem = createStyledHOC(
  RadioGroupItemFrame,
  (propsIn: RadioGroupItemExtraProps, ref) => {
    const props: RadioGroupItemProps = propsIn
    const {
      value,
      labelledBy,
      onPress,
      onKeyDown,
      onFocus,
      disabled,
      id,
      activeStyle,
      activeTheme,
      ...rest
    } = props

    const {
      providerValue,
      checked,
      bubbleInput,
      rovingFocusGroupAttrs,
      frameAttrs,
      isFormControl,
      native,
    } = useRadioGroupItem({
      radioGroupContext: RadioGroupContext,
      ref,
      value,
      id,
      labelledBy,
      disabled,
      onPress: onPress!,
      onKeyDown,
      onFocus,
    })

    return (
      <RadioGroupItemContext.Provider value={providerValue}>
        {isWeb && native ? (
          bubbleInput
        ) : (
          <>
            <RovingFocusGroup.Item {...rovingFocusGroupAttrs}>
              <RadioGroupItemFrame
                theme={checked ? (activeTheme ?? null) : null}
                onFocus={onFocus}
                {...frameAttrs}
                {...rest}
                style={[rest.style, checked && activeStyle]}
              />
            </RovingFocusGroup.Item>
            {isFormControl && bubbleInput}
          </>
        )}
      </RadioGroupItemContext.Provider>
    )
  }
)

RadioGroupItem.displayName = 'RadioGroupItem'

const RadioGroupIndicator = createStyledHOC(
  RadioGroupIndicatorFrame,
  (propsIn: RadioGroupIndicatorExtraProps, forwardedRef) => {
    const props: RadioGroupIndicatorProps = propsIn
    const { forceMount, disabled, ...indicatorProps } = props
    const { checked, ...useIndicatorRest } = useRadioGroupItemIndicator({
      radioGroupItemContext: RadioGroupItemContext,
      disabled,
    })

    if (forceMount || checked) {
      return (
        <RadioGroupIndicatorFrame
          {...useIndicatorRest}
          ref={forwardedRef}
          {...indicatorProps}
        />
      )
    }

    return null
  }
)

RadioGroupIndicator.displayName = 'RadioGroupIndicator'

export const RadioGroup = withStaticProperties(RadioGroupComponent, {
  Item: RadioGroupItem,
  Indicator: RadioGroupIndicator,
})

RadioGroup.displayName = 'RadioGroup'
