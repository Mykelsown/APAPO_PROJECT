import { useEffect, useState, type ReactNode } from 'react'
import { api } from '../api/client'
import { session } from '../api/session'
import { AuthContext } from './useAuth'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => session.get())

  useEffect(() => {
    const handleUnauthorized = () => {
      session.clear()
      setToken(null)
    }
    window.addEventListener('apapo:unauthorized', handleUnauthorized)
    return () => window.removeEventListener('apapo:unauthorized', handleUnauthorized)
  }, [])

  async function login(phone: string, pin: string) {
    const res = await api.auth.login({ phone, pin })
    session.set(res.token)
    setToken(res.token)
  }

  function completeOnboarding(newToken: string) {
    session.set(newToken)
    setToken(newToken)
  }

  async function logout() {
    try {
      await api.auth.logout()
    } finally {
      session.clear()
      setToken(null)
    }
  }

  return (
    <AuthContext.Provider
      value={{
        token,
        isAuthenticated: Boolean(token),
        login,
        completeOnboarding,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
