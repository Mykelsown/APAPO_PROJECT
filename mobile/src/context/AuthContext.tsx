import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { api, setUnauthorizedHandler } from '../api/client.ts'
import { clearSessionAsync, hydrateSession, mobileSession } from '../api/session.ts'
import { PrivacyContext } from './PrivacyContext.tsx'
import { useTheme } from './ThemeContext.tsx'

interface AuthContextValue {
  token: string | null
  isHydrating: boolean
  isAuthenticated: boolean
  setSessionToken: (token: string) => void
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const { syncFromStorage } = useTheme()
  const privacyCtx = useContext(PrivacyContext)
  const [token, setToken] = useState<string | null>(() => mobileSession.get())
  const [isHydrating, setIsHydrating] = useState(true)

  useEffect(() => {
    let active = true
    ;(async () => {
      try {
        await hydrateSession()
        if (active) {
          syncFromStorage()
          privacyCtx?.syncFromStorage()
          setToken(mobileSession.get())
        }
      } finally {
        if (active) setIsHydrating(false)
      }
    })()

    setUnauthorizedHandler(() => {
      setToken(null)
    })

    return () => {
      active = false
      setUnauthorizedHandler(null)
    }
  }, [])

  const setSessionToken = useCallback((nextToken: string) => {
    setToken(nextToken)
  }, [])

  const logout = useCallback(async () => {
    try {
      await api.auth.logout().catch(() => undefined)
    } finally {
      await clearSessionAsync()
      setToken(null)
    }
  }, [])

  return (
    <AuthContext.Provider
      value={{
        token,
        isHydrating,
        isAuthenticated: Boolean(token),
        setSessionToken,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
