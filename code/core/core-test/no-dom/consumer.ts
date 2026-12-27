import type { View } from '@tamagui/core'

export type NativeView = typeof View

// @ts-expect-error importing core must not install browser globals in a native app
document.createElement('div')
