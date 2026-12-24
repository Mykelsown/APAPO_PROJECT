export type ThemeMode = 'light' | 'dark'

export interface ThemeTokens {
  mode: ThemeMode
  backdrop: string
  canvas: string
  authCanvas: string
  authFooter: string
  surface: string
  surfaceSubtle: string
  surfaceMuted: string
  pine: string
  pineCard: string
  pineTile: string
  pineBorder: string
  pineDivider: string
  borderCard: string
  borderInput: string
  borderFocus: string
  borderSelected: string
  borderError: string
  ink: string
  inkMuted: string
  inkOnDark: string
  inkOnDarkMuted: string
  teal: string
  mint: string
  mintBright: string
  mintSoft: string
  peach: string
  peachSurface: string
  peachBorder: string
  peachInk: string
  danger: string
  dangerSurface: string
  dangerBorder: string
  disabledBg: string
  disabledText: string
  btnPrimaryBg: string
  btnPrimaryText: string
  logoLightStroke: string
  logoDarkStroke: string
}

export const LIGHT_TOKENS: ThemeTokens = {
  mode: 'light',
  backdrop: '#e4f2eb',
  canvas: '#faf9f5',
  authCanvas: '#f9f8f3',
  authFooter: '#edf3ed',
  surface: '#ffffff',
  surfaceSubtle: '#eef7f2',
  surfaceMuted: '#f1f6f4',
  pine: '#042f2e',
  pineCard: '#0b3b38',
  pineTile: '#104541',
  pineBorder: '#25554e',
  pineDivider: '#38685f',
  borderCard: '#d9e5e0',
  borderInput: '#baccbf',
  borderFocus: '#0f766e',
  borderSelected: '#80b39f',
  borderError: '#bd6655',
  ink: '#042f2e',
  inkMuted: '#516560',
  inkOnDark: '#ffffff',
  inkOnDarkMuted: '#c0ded2',
  teal: '#0f766e',
  mint: '#bdf1db',
  mintBright: '#c7f9dc',
  mintSoft: '#edf5ef',
  peach: '#f2b7a3',
  peachSurface: '#fae8df',
  peachBorder: '#eed6cc',
  peachInk: '#743b2e',
  danger: '#9f2d36',
  dangerSurface: '#fae8df',
  dangerBorder: '#e5c6c8',
  disabledBg: '#e1ebe4',
  disabledText: '#456357',
  btnPrimaryBg: '#042f2e',
  btnPrimaryText: '#ffffff',
  logoLightStroke: '#0F766E',
  logoDarkStroke: '#C7F9DC',
}

export const DARK_TOKENS: ThemeTokens = {
  mode: 'dark',
  backdrop: '#021d1c',
  canvas: '#042524',
  authCanvas: '#042524',
  authFooter: '#0b3330',
  surface: '#0b3330',
  surfaceSubtle: '#10403c',
  surfaceMuted: '#0f3a36',
  pine: '#042f2e',
  pineCard: '#0b3b38',
  pineTile: '#104541',
  pineBorder: '#25554e',
  pineDivider: '#2d6158',
  borderCard: '#25554e',
  borderInput: '#47877d',
  borderFocus: '#5eead4',
  borderSelected: '#5eead4',
  borderError: '#f6cbbd',
  ink: '#e0f3eb',
  inkMuted: '#9fc4b8',
  inkOnDark: '#e0f3eb',
  inkOnDarkMuted: '#9fc4b8',
  teal: '#5eead4',
  mint: '#bdf1db',
  mintBright: '#c7f9dc',
  mintSoft: '#144b45',
  peach: '#f2b7a3',
  peachSurface: '#3a221d',
  peachBorder: '#6b3e34',
  peachInk: '#f6cbbd',
  danger: '#fca5a5',
  dangerSurface: '#3b1518',
  dangerBorder: '#7f1d1d',
  disabledBg: '#10403c',
  disabledText: '#7fa89b',
  btnPrimaryBg: '#145b54',
  btnPrimaryText: '#ffffff',
  logoLightStroke: '#bdf1db',
  logoDarkStroke: '#C7F9DC',
}

export const FONTS = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  monoRegular: 'IBMPlexMono_400Regular',
  monoMedium: 'IBMPlexMono_500Medium',
  monoSemibold: 'IBMPlexMono_600SemiBold',
  monoBold: 'IBMPlexMono_700Bold',
} as const

export const TABULAR_NUMS = {
  fontVariant: ['tabular-nums'] as ['tabular-nums'],
}
