import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { getStoredTheme, setStoredTheme } from '../api/session.ts'
import { DARK_TOKENS, LIGHT_TOKENS, type ThemeMode, type ThemeTokens } from '../theme/tokens.ts'

interface ThemeContextValue {
  mode: ThemeMode
  isDark: boolean
  tokens: ThemeTokens
  setMode: (mode: ThemeMode) => void
  toggleTheme: () => void
  syncFromStorage: () => void
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>(() => getStoredTheme() ?? 'light')

  const setMode = useCallback((next: ThemeMode) => {
    setModeState(next)
    setStoredTheme(next)
  }, [])

  const toggleTheme = useCallback(() => {
    setModeState((curr) => {
      const next: ThemeMode = curr === 'light' ? 'dark' : 'light'
      setStoredTheme(next)
      return next
    })
  }, [])

  const syncFromStorage = useCallback(() => {
    const stored = getStoredTheme()
    if (stored) setModeState(stored)
  }, [])

  const value = useMemo(
    () => ({
      mode,
      isDark: mode === 'dark',
      tokens: mode === 'dark' ? DARK_TOKENS : LIGHT_TOKENS,
      setMode,
      toggleTheme,
      syncFromStorage,
    }),
    [mode, setMode, toggleTheme, syncFromStorage],
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider')
  return ctx
}
