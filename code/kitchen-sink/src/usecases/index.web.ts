// web-only usecase registry (lazy). excludes native-only deps
// (react-native-keyboard-controller, react-native-actions-sheet, react-native-teleport).
// AUTO-SHAPED lazy registry: each usecase module is required (and therefore
// evaluated) only when its component is first accessed, not when this index loads.
// Object.keys(useCases) lists names without evaluating any usecase (getters are not
// invoked by Object.keys); useCases[name] evaluates just that one. This avoids the
// per-launch eval of every usecase that made Detox app relaunches slow.
import type { ComponentType } from 'react'

const loaders: Record<string, () => ComponentType<any>> = {
  MenuTriggerGroupCase: () => require('./MenuTriggerGroupCase').MenuTriggerGroupCase,
  SurfaceCase: () => require('./SurfaceCase').SurfaceCase,
  RovingFocusCase: () => require('./RovingFocusCase').RovingFocusCase,
  IOS26StatusBarPortalCase: () =>
    require('./IOS26StatusBarPortalCase').IOS26StatusBarPortalCase,
  ThemeUpdateNativeCase: () => require('./ThemeUpdateNativeCase').ThemeUpdateNativeCase,
  ThemeUpdateCase: () => require('./ThemeUpdateCase').ThemeUpdateCase,
  V3BetaReadyToTestCase: () => require('./V3BetaReadyToTestCase').V3BetaReadyToTestCase,
  AnimatedByProp: () => require('./AnimatedByProp').AnimatedByProp,
  LogoDotInterruptCase: () => require('./LogoDotInterruptCase').LogoDotInterruptCase,
  MotionSSRHydrationCase: () =>
    require('./MotionSSRHydrationCase').MotionSSRHydrationCase,
  ReanimatedEmitterLatchCase: () =>
    require('./ReanimatedEmitterLatchCase').ReanimatedEmitterLatchCase,
  GroupDisabledStyleLatchCase: () =>
    require('./GroupDisabledStyleLatchCase').GroupDisabledStyleLatchCase,
  GroupNestedNotifyLoopCase: () =>
    require('./GroupNestedNotifyLoopCase').GroupNestedNotifyLoopCase,
  ReanimatedStuckHoverCase: () =>
    require('./ReanimatedStuckHoverCase').ReanimatedStuckHoverCase,
  AvoidRerendersHoverCase: () =>
    require('./AvoidRerendersHoverCase').AvoidRerendersHoverCase,
  ReanimatedPlatformDriverHoverCase: () =>
    require('./ReanimatedPlatformDriverHoverCase').ReanimatedPlatformDriverHoverCase,
  AnimatePresenceEnterExitCase: () =>
    require('./AnimatePresenceEnterExitCase').AnimatePresenceEnterExitCase,
  AnimatePresenceExitTest: () =>
    require('./AnimatePresenceExitTest').AnimatePresenceExitTest,
  AnimationComprehensiveCase: () =>
    require('./AnimationComprehensiveCase').AnimationComprehensiveCase,
  PublicAnimatedNumberCase: () =>
    require('./PublicAnimatedNumberCase').PublicAnimatedNumberCase,
  RawAnimatedValueCase: () => require('./RawAnimatedValueCase').RawAnimatedValueCase,
  CSSAnimatedNumberCompletionCase: () =>
    require('./CSSAnimatedNumberCompletionCase').CSSAnimatedNumberCompletionCase,
  CSSAnimationLifecycleCase: () =>
    require('./CSSAnimationLifecycleCase').CSSAnimationLifecycleCase,
  MotionLinkedBenchmarkCase: () =>
    require('./MotionLinkedBenchmarkCase').MotionLinkedBenchmarkCase,
  AnimationsWithMediaQueriesCase: () =>
    require('./AnimationsWithMediaQueriesCase').AnimationsWithMediaQueriesCase,
  AnimatedDOMPropsCase: () => require('./AnimatedDOMPropsCase').AnimatedDOMPropsCase,
  ThemeMediaAnimationCase: () =>
    require('./ThemeMediaAnimationCase').ThemeMediaAnimationCase,
  Benchmark: () => require('./Benchmark').Benchmark,
  ButtonCircular: () => require('./ButtonCircular').ButtonCircular,
  ButtonCustom: () => require('./ButtonCustom').ButtonCustom,
  ButtonIconColor: () => require('./ButtonIconColor').ButtonIconColor,
  IconFontSizing: () => require('./IconFontSizing').IconFontSizing,
  ButtonInverse: () => require('./ButtonInverse').ButtonInverse,
  ButtonSkin: () => require('./ButtonSkin').ButtonSkin,
  ButtonUnstyled: () => require('./ButtonUnstyled').ButtonUnstyled,
  CheckboxDisabledOnPress: () =>
    require('./CheckboxDisabledOnPress').CheckboxDisabledOnPress,
  ClickDuringEnterCase: () => require('./ClickDuringEnterCase').ClickDuringEnterCase,
  CodeExamplesInput: () => require('./CodeExamplesInput').CodeExamplesInput,
  ColorTokenFallback: () => require('./ColorTokenFallback').ColorTokenFallback,
  CompilerExtraction: () => require('./CompilerExtraction').CompilerExtraction,
  CompilerTernaryActive: () => require('./CompilerTernaryActive').CompilerTernaryActive,
  ComplexVariants: () => require('./ComplexVariants').ComplexVariants,
  ControlSizesCase: () => require('./ControlSizesCase').ControlSizesCase,
  CrashAdaptSheet: () => require('./CrashAdaptSheet').CrashAdaptSheet,
  CustomStyledAnimatedPopover: () =>
    require('./CustomStyledAnimatedPopover').CustomStyledAnimatedPopover,
  CustomStyledAnimatedTooltip: () =>
    require('./CustomStyledAnimatedTooltip').CustomStyledAnimatedTooltip,
  DelayedEnterStyleCase: () => require('./DelayedEnterStyleCase').DelayedEnterStyleCase,
  DriverConditionedDiscreteCase: () =>
    require('./DriverConditionedDiscreteCase').DriverConditionedDiscreteCase,
  DriverDisableAnimationPropsCase: () =>
    require('./DriverDisableAnimationPropsCase').DriverDisableAnimationPropsCase,
  DOMNodeAPIs: () => require('./DOMNodeAPIs').DOMNodeAPIs,
  DialogFocusScopeCase: () => require('./DialogFocusScopeCase').DialogFocusScopeCase,
  DialogFocusScopeDebug: () => require('./DialogFocusScopeDebug').DialogFocusScopeDebug,
  DialogForceClassNameThemeCase: () =>
    require('./DialogForceClassNameThemeCase').DialogForceClassNameThemeCase,
  DialogNestedCase: () => require('./DialogNestedCase').DialogNestedCase,
  DismissLayerStackingCase: () =>
    require('./DismissLayerStackingCase').DismissLayerStackingCase,
  DismissableLayerToggleCase: () =>
    require('./DismissableLayerToggleCase').DismissableLayerToggleCase,
  PopoverAriaControlsCase: () =>
    require('./PopoverAriaControlsCase').PopoverAriaControlsCase,
  DialogOpenControlled: () => require('./DialogOpenControlled').DialogOpenControlled,
  DialogPresenceCompletionCase: () =>
    require('./DialogPresenceCompletionCase').DialogPresenceCompletionCase,
  DialogPointerEventsCase: () =>
    require('./DialogPointerEventsCase').DialogPointerEventsCase,
  PopupConformanceCase: () => require('./PopupConformanceCase').PopupConformanceCase,
  DialogScopedCase: () => require('./DialogScopedCase').DialogScopedCase,
  DialogSheetAdaptCase: () => require('./DialogSheetAdaptCase').DialogSheetAdaptCase,
  SheetDialogNamingCase: () => require('./SheetDialogNamingCase').SheetDialogNamingCase,
  DialogSheetAdaptHandoffCase: () =>
    require('./DialogSheetAdaptHandoffCase').DialogSheetAdaptHandoffCase,
  DialogSheetAdaptReopenCase: () =>
    require('./DialogSheetAdaptReopenCase').DialogSheetAdaptReopenCase,
  DialogSheetAdaptResizeCase: () =>
    require('./DialogSheetAdaptResizeCase').DialogSheetAdaptResizeCase,
  DialogSheetAdaptUnmountCase: () =>
    require('./DialogSheetAdaptUnmountCase').DialogSheetAdaptUnmountCase,
  AdaptLiveSlotSpikeCase: () =>
    require('./AdaptLiveSlotSpikeCase').AdaptLiveSlotSpikeCase,
  AdaptFirstCommitCase: () => require('./AdaptFirstCommitCase').AdaptFirstCommitCase,
  AdaptNestedBoundaryCase: () =>
    require('./AdaptNestedBoundaryCase').AdaptNestedBoundaryCase,
  Example: () => require('./Example').Example,
  ExitCompletionCase: () => require('./ExitCompletionCase').ExitCompletionCase,
  PopoverFirstOpenEnterCase: () =>
    require('./PopoverFirstOpenEnterCase').PopoverFirstOpenEnterCase,
  OnTransitionCase: () => require('./OnTransitionCase').OnTransitionCase,
  StyleValidation: () => require('./StyleValidation').StyleValidation,
  FocusScopeNoFocusCase: () => require('./FocusScopeNoFocusCase').FocusScopeNoFocusCase,
  ExitStyleNewKeyCase: () => require('./ExitStyleNewKeyCase').ExitStyleNewKeyCase,
  FocusVisibleButton: () => require('./FocusVisibleButton').FocusVisibleButton,
  FocusVisibleButtonPointer: () =>
    require('./FocusVisibleButtonPointer').FocusVisibleButtonPointer,
  FocusVisibleButtonWithFocusStyle: () =>
    require('./FocusVisibleButtonWithFocusStyle').FocusVisibleButtonWithFocusStyle,
  FontTokensInVariants: () => require('./FontTokensInVariants').FontTokensInVariants,
  FocusWithinCase: () => require('./FocusWithinCase').FocusWithinCase,
  FieldReactHookFormBridgeCase: () =>
    require('./FieldReactHookFormBridgeCase').FieldReactHookFormBridgeCase,
  FieldValidatedSignupCase: () =>
    require('./FieldValidatedSignupCase').FieldValidatedSignupCase,
  FlatValueProgramsCase: () => require('./FlatValueProgramsCase').FlatValueProgramsCase,
  FontLanguageSwapCase: () => require('./FontLanguageSwapCase').FontLanguageSwapCase,
  ProgramCascadeCase: () => require('./ProgramCascadeCase').ProgramCascadeCase,
  ProgramBlockDeliveryCase: () =>
    require('./ProgramBlockDeliveryCase').ProgramBlockDeliveryCase,
  FormButtonTypeCase: () => require('./FormButtonTypeCase').FormButtonTypeCase,
  GroupHoverMobile: () => require('./GroupHoverMobile').GroupHoverMobile,
  GroupPressInVariant: () => require('./GroupPressInVariant').GroupPressInVariant,
  GroupPseudoVariantOverride: () =>
    require('./GroupPseudoVariantOverride').GroupPseudoVariantOverride,
  GroupPressNative: () => require('./GroupPressNative').GroupPressNative,
  GroupPressTransitionMatrix: () =>
    require('./GroupPressTransitionMatrix').GroupPressTransitionMatrix,
  GroupProp: () => require('./GroupProp').GroupProp,
  GlobalScopedTriggerIsolationCase: () =>
    require('./GlobalScopedTriggerIsolationCase').GlobalScopedTriggerIsolationCase,
  MediaQueryGtMd: () => require('./MediaQueryGtMd').MediaQueryGtMd,
  MediaQueries: () => require('./MediaQueries').MediaQueries,
  MotionReduceCase: () => require('./MotionReduceCase').MotionReduceCase,
  MenuAboveDialogCase: () => require('./MenuAboveDialogCase').MenuAboveDialogCase,
  MenuAnimatePositionCase: () =>
    require('./MenuAnimatePositionCase').MenuAnimatePositionCase,
  MenuAnimatePositionToggleCase: () =>
    require('./MenuAnimatePositionToggleCase').MenuAnimatePositionToggleCase,
  MenuAccessibilityCase: () => require('./MenuAccessibilityCase').MenuAccessibilityCase,
  MenuTriggerHandlersCase: () =>
    require('./MenuTriggerHandlersCase').MenuTriggerHandlersCase,
  ContextMenuControlledCase: () =>
    require('./ContextMenuControlledCase').ContextMenuControlledCase,
  MenuItemFocusCase: () => require('./MenuItemFocusCase').MenuItemFocusCase,
  MenuArrowAnimatePresenceCase: () =>
    require('./MenuArrowAnimatePresenceCase').MenuArrowAnimatePresenceCase,
  MenuAsChildPositionCase: () =>
    require('./MenuAsChildPositionCase').MenuAsChildPositionCase,
  MenuAutoResizeCase: () => require('./MenuAutoResizeCase').MenuAutoResizeCase,
  MenuFocusLeaveCase: () => require('./MenuFocusLeaveCase').MenuFocusLeaveCase,
  MenuHighlightCase: () => require('./MenuHighlightCase').MenuHighlightCase,
  MenuMultiTriggerCase: () => require('./MenuMultiTriggerCase').MenuMultiTriggerCase,
  MenuItemPseudoOverrideCase: () =>
    require('./MenuItemPseudoOverrideCase').MenuItemPseudoOverrideCase,
  MenuBottomCase: () => require('./MenuBottomCase').MenuBottomCase,
  MenuOverflowCase: () => require('./MenuOverflowCase').MenuOverflowCase,
  MenuDismissOnScrollCase: () =>
    require('./MenuDismissOnScrollCase').MenuDismissOnScrollCase,
  MenuRadioGroupCase: () => require('./MenuRadioGroupCase').MenuRadioGroupCase,
  MenuSubCase: () => require('./MenuSubCase').MenuSubCase,
  MenuSubNestedPositionCase: () =>
    require('./MenuSubNestedPositionCase').MenuSubNestedPositionCase,
  MenuSubLeftCase: () => require('./MenuSubLeftCase').MenuSubLeftCase,
  MultiDriverAnimation: () => require('./MultiDriverAnimation').MultiDriverAnimation,
  NativeMixedDriverCase: () => require('./NativeMixedDriverCase').NativeMixedDriverCase,
  MenuSubStyledCase: () => require('./MenuSubStyledCase').MenuSubStyledCase,
  MenuThemeCase: () => require('./MenuThemeCase').MenuThemeCase,
  GroupUseCases: () => require('./GroupUseCases').GroupUseCases,
  HeightMediaQueryOverrideCase: () =>
    require('./HeightMediaQueryOverrideCase').HeightMediaQueryOverrideCase,
  IconFillStroke: () => require('./IconFillStroke').IconFillStroke,
  ImageObjectFit: () => require('./ImageObjectFit').ImageObjectFit,
  ImageTokenStyle: () => require('./ImageTokenStyle').ImageTokenStyle,
  InputAutoFocusAfterMenuCase: () =>
    require('./InputAutoFocusAfterMenuCase').InputAutoFocusAfterMenuCase,
  InputAutoFocusStyledCase: () =>
    require('./InputAutoFocusStyledCase').InputAutoFocusStyledCase,
  InputRefCase: () => require('./InputRefCase').InputRefCase,
  ThemedListItem: () => require('./ListItem').ThemedListItem,
  NewInputBasic: () => require('./NewInputBasic').NewInputBasic,
  InputTextShorthand: () => require('./InputTextShorthand').InputTextShorthand,
  OpacityModifierCase: () => require('./OpacityModifierCase').OpacityModifierCase,
  OnLayoutCase: () => require('./OnLayoutCase').OnLayoutCase,
  OnLayoutScaleCase: () => require('./OnLayoutScaleCase').OnLayoutScaleCase,
  OnLayoutStressCase: () => require('./OnLayoutStressCase').OnLayoutStressCase,
  NewInputEvents: () => require('./NewInputEvents').NewInputEvents,
  OverlayStyled: () => require('./OverlayStyled').OverlayStyled,
  PlaceholderTextColor: () => require('./PlaceholderTextColor').PlaceholderTextColor,
  PointerEventsCase: () => require('./PointerEventsCase').PointerEventsCase,
  ProgressFirstPaint: () => require('./ProgressFirstPaint').ProgressFirstPaint,
  PopoverAdaptSheetUnmountCase: () =>
    require('./PopoverAdaptSheetUnmountCase').PopoverAdaptSheetUnmountCase,
  PopoverAndMenuMultiTriggerCase: () =>
    require('./PopoverAndMenuMultiTriggerCase').PopoverAndMenuMultiTriggerCase,
  PopoverCase: () => require('./PopoverCase').PopoverCase,
  PopoverAnimatePositionCase: () => require('./PopoverCase').PopoverAnimatePositionCase,
  PopoverHoverableDelayCase: () =>
    require('./PopoverHoverableCase').PopoverHoverableDelayCase,
  PopoverHoverableRestMsCase: () =>
    require('./PopoverHoverableCase').PopoverHoverableRestMsCase,
  PopoverHoverableExitAnimCase: () =>
    require('./PopoverHoverableCase').PopoverHoverableExitAnimCase,
  PopoverHoverableSafePolygonCase: () =>
    require('./PopoverHoverableCase').PopoverHoverableSafePolygonCase,
  PopoverHoverableDisableClickCase: () =>
    require('./PopoverHoverableDisableClickCase').PopoverHoverableDisableClickCase,
  PopoverHoverableScopedCase: () =>
    require('./PopoverHoverableScopedCase').PopoverHoverableScopedCase,
  PopoverHoverableRapidCase: () =>
    require('./PopoverHoverableRapidCase').PopoverHoverableRapidCase,
  PopoverContentStyledPlusAnimations: () =>
    require('./PopoverContentStyledPlusAnimations').PopoverContentStyledPlusAnimations,
  PopoverFocusScopeCase: () => require('./PopoverFocusScopeCase').PopoverFocusScopeCase,
  PopoverScopedCase: () => require('./PopoverScopedCase').PopoverScopedCase,
  PopoverTriggerIsolationCase: () =>
    require('./PopoverTriggerIsolationCase').PopoverTriggerIsolationCase,
  PressStyleNative: () => require('./PressStyleNative').PressStyleNative,
  PressStyleScrollStuck: () => require('./PressStyleScrollStuck').PressStyleScrollStuck,
  PseudoStyleMerge: () => require('./PseudoStyleMerge').PseudoStyleMerge,
  PseudoTransitionCase: () => require('./PseudoTransitionCase').PseudoTransitionCase,
  RemoveScrollCase: () => require('./RemoveScrollCase').RemoveScrollCase,
  RenderPropCase: () => require('./RenderPropCase').RenderPropCase,
  SafeAreaValue: () => require('./SafeAreaValue').SafeAreaValue,
  ScrollViewRefCase: () => require('./ScrollViewRefCase').ScrollViewRefCase,
  SecondPage: () => require('./SecondPage').SecondPage,
  SelectAdaptSheetUnmountCase: () =>
    require('./SelectAdaptSheetUnmountCase').SelectAdaptSheetUnmountCase,
  SelectAndroidOnPress: () => require('./SelectAndroidOnPress').SelectAndroidOnPress,
  SelectFocusScopeCase: () => require('./SelectFocusScopeCase').SelectFocusScopeCase,
  SelectMultipleCase: () => require('./SelectMultipleCase').SelectMultipleCase,
  SelectRemount: () => require('./SelectRemount').SelectRemount,
  SelectRenderProbeCase: () => require('./SelectRenderProbeCase').SelectRenderProbeCase,
  SelectRtlCase: () => require('./SelectRtlCase').SelectRtlCase,
  SelectSkin: () => require('./SelectSkin').SelectSkin,
  Shadows: () => require('./Shadows').Shadows,
  ShorthandVariables: () => require('./ShorthandVariables').ShorthandVariables,
  SheetAnimationCase: () => require('./SheetAnimationCase').SheetAnimationCase,
  SheetReopenDragCase: () => require('./SheetReopenDragCase').SheetReopenDragCase,
  SheetOnAnimationCompleteCase: () =>
    require('./SheetOnAnimationCompleteCase').SheetOnAnimationCompleteCase,
  SheetDragCase: () => require('./SheetDragCase').SheetDragCase,
  SheetDragFadeCase: () => require('./SheetDragFadeCase').SheetDragFadeCase,
  SheetDragResistCase: () => require('./SheetDragResistCase.web').SheetDragResistCase,
  SheetOverlayStyleCase: () => require('./SheetOverlayStyleCase').SheetOverlayStyleCase,
  SheetScrollableDrag: () => require('./SheetScrollableDrag').SheetScrollableDrag,
  SheetScrollLockCase: () => require('./SheetScrollLockCase').SheetScrollLockCase,
  SheetSkin: () => require('./SheetSkin').SheetSkin,
  SheetSnapPointsFitCase: () =>
    require('./SheetSnapPointsFitCase').SheetSnapPointsFitCase,
  SheetWebKeyboardCase: () => require('./SheetWebKeyboardCase').SheetWebKeyboardCase,
  SheetWebKeyboardAutoFocusCase: () =>
    require('./SheetWebKeyboardAutoFocusCase').SheetWebKeyboardAutoFocusCase,
  SlowThemeReRender: () => require('./SlowThemeReRender').SlowThemeReRender,
  SpinnerCustomColors: () => require('./SpinnerCustomColors').SpinnerCustomColors,
  StackZIndex: () => require('./StackZIndex').StackZIndex,
  StyledAnchor: () => require('./StyledAnchor').StyledAnchor,
  StyledButtonAnimationAuto: () =>
    require('./StyledButtonAnimationAuto').StyledButtonAnimationAuto,
  StyledButtonTheme: () => require('./StyledButtonTheme').StyledButtonTheme,
  StyledButtonVariantPseudo: () =>
    require('./StyledButtonVariantPseudo').StyledButtonVariantPseudo,
  StyledButtonVariantPseudoMerge: () =>
    require('./StyledButtonVariantPseudoMerge').StyledButtonVariantPseudoMerge,
  StyledCheckboxTheme: () => require('./StyledCheckboxTheme').StyledCheckboxTheme,
  StyledContextColor: () => require('./StyledContextColor').StyledContextColor,
  StyledContextTokens: () => require('./StyledContextTokens').StyledContextTokens,
  StyledIconColor: () => require('./StyledIconColor').StyledIconColor,
  StyledInputFocusStyle: () => require('./StyledInputFocusStyle').StyledInputFocusStyle,
  StyledInputOnFocus: () => require('./StyledInputOnFocus').StyledInputOnFocus,
  StyledMediaQueryMerge: () => require('./StyledMediaQueryMerge').StyledMediaQueryMerge,
  StyledOverridePsuedo: () => require('./StyledOverridePsuedo').StyledOverridePsuedo,
  StyledStyleableInputOnFocus: () =>
    require('./StyledStyleableInputOnFocus').StyledStyleableInputOnFocus,
  StyledStyleableInputVariant: () =>
    require('./StyledStyleableInputVariant').StyledStyleableInputVariant,
  StyledStyledStyleableInputOnFocus: () =>
    require('./StyledStyledStyleableInputOnFocus').StyledStyledStyleableInputOnFocus,
  StyledVariantTextColor: () =>
    require('./StyledVariantTextColor').StyledVariantTextColor,
  StyledViewOnFocus: () => require('./StyledViewOnFocus').StyledViewOnFocus,
  StressPage: () => require('./StressPage').StressPage,
  StyleCompatCase: () => require('./StyleCompatCase').StyleCompatCase,
  StylePlatform: () => require('./StylePlatform').StylePlatform,
  StyleProp: () => require('./StyleProp').StyleProp,
  StyleStabilityBench: () => require('./StyleStabilityBench').StyleStabilityBench,
  SliderFormCase: () => require('./SliderFormCase').SliderFormCase,
  TabsOnInteraction: () => require('./TabsOnInteraction').TabsOnInteraction,
  TabsHeadlessCase: () => require('./TabsHeadlessCase').TabsHeadlessCase,
  TextNestedInheritance: () => require('./TextNestedInheritance').TextNestedInheritance,
  TextOverflowEllipsis: () => require('./TextOverflowEllipsis').TextOverflowEllipsis,
  TabHoverAnimationCase: () => require('./TabHoverAnimationCase').TabHoverAnimationCase,
  ThemeChange: () => require('./ThemeChange').ThemeChange,
  ThemeConditionalName: () => require('./ThemeConditionalName').ThemeConditionalName,
  ThemeChangeBasic: () => require('./ThemeChangeBasic').ThemeChangeBasic,
  ThemeComponentResolution: () =>
    require('./ThemeComponentResolution').ThemeComponentResolution,
  ThemeMutation: () => require('./ThemeMutation').ThemeMutation,
  ThemeInverse: () => require('./ThemeInverse').ThemeInverse,
  ThemeLevels: () => require('./ThemeLevels').ThemeLevels,
  ThemeNested: () => require('./ThemeNested').ThemeNested,
  ThemeShallowCase: () => require('./ThemeShallowCase').ThemeShallowCase,
  ToastAboveDialogCase: () => require('./ToastAboveDialogCase').ToastAboveDialogCase,
  ToastMultipleCase: () => require('./ToastMultipleCase').ToastMultipleCase,
  ToastNativeNotificationCase: () =>
    require('./ToastNativeNotificationCase').ToastNativeNotificationCase,
  ToggleGroupActiveProps: () =>
    require('./ToggleGroupActiveProps').ToggleGroupActiveProps,
  ToggleGroupXGroupCase: () => require('./ToggleGroupXGroupCase').ToggleGroupXGroupCase,
  ToggleGroupFilledActiveCase: () =>
    require('./ToggleGroupFilledActiveCase').ToggleGroupFilledActiveCase,
  AccordionDefaultOpenCase: () =>
    require('./AccordionDefaultOpenCase').AccordionDefaultOpenCase,
  TooltipAnimationCase: () => require('./TooltipAnimationCase').TooltipAnimationCase,
  TooltipCase: () => require('./TooltipCase').TooltipCase,
  TooltipGlobalPatternCase: () =>
    require('./TooltipGlobalPatternCase').TooltipGlobalPatternCase,
  TooltipGroupCase: () => require('./TooltipGroupCase').TooltipGroupCase,
  TooltipStaticClobberCase: () =>
    require('./TooltipStaticClobberCase').TooltipStaticClobberCase,
  TooltipToolbarRowCase: () => require('./TooltipToolbarRowCase').TooltipToolbarRowCase,
  TooltipPositionJumpCase: () =>
    require('./TooltipPositionJumpCase').TooltipPositionJumpCase,
  TooltipTriggerInlineCase: () =>
    require('./TooltipTriggerInlineCase').TooltipTriggerInlineCase,
  TooltipMultiTriggerCase: () =>
    require('./TooltipMultiTriggerCase').TooltipMultiTriggerCase,
  TransformMediaQueryMerge: () =>
    require('./TransformMediaQueryMerge').TransformMediaQueryMerge,
  UseCases: () => require('./UseCases').UseCases,
  NumberOfLinesFontStyles: () =>
    require('./NumberOfLinesFontStyles').NumberOfLinesFontStyles,
  NumberOfLinesMediaQuery: () =>
    require('./NumberOfLinesMediaQuery').NumberOfLinesMediaQuery,
  UseTheme: () => require('./UseTheme').UseTheme,
  AccentAndColorThemes: () => require('./AccentAndColorThemes').AccentAndColorThemes,
  VariantFontFamily: () => require('./VariantFontFamily').VariantFontFamily,
  VariantsOrder: () => require('./VariantsOrder').VariantsOrder,
  VisibilityCase: () => require('./VisibilityCase').VisibilityCase,
  ZIndex: () => require('./ZIndex').ZIndex,
  NestedPressExclusive: () => require('./NestedPressExclusive').NestedPressExclusive,
  SliderScrollOffsetCase: () =>
    require('./SliderScrollOffsetCase').SliderScrollOffsetCase,
}

export const useCases: Record<string, ComponentType<any>> = {}
for (const key of Object.keys(loaders)) {
  Object.defineProperty(useCases, key, {
    enumerable: true,
    configurable: true,
    get: () => loaders[key](),
  })
}
