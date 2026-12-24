import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { getStoredHideBalance, setStoredHideBalance } from '../api/session.ts'

interface PrivacyContextValue {
  hideBalance: boolean
  setHideBalance: (v: boolean) => void
  toggleHideBalance: () => void
  syncFromStorage: () => void
}

export const PrivacyContext = createContext<PrivacyContextValue | null>(null)

export function PrivacyProvider({ children }: { children: ReactNode }) {
  const [hideBalance, setHideBalanceState] = useState<boolean>(() => getStoredHideBalance())

  const setHideBalance = useCallback((next: boolean) => {
    setHideBalanceState(next)
    setStoredHideBalance(next)
  }, [])

  const toggleHideBalance = useCallback(() => {
    setHideBalanceState((curr) => {
      const next = !curr
      setStoredHideBalance(next)
      return next
    })
  }, [])

  const syncFromStorage = useCallback(() => {
    setHideBalanceState(getStoredHideBalance())
  }, [])

  const value = useMemo(
    () => ({
      hideBalance,
      setHideBalance,
      toggleHideBalance,
      syncFromStorage,
    }),
    [hideBalance, setHideBalance, toggleHideBalance, syncFromStorage],
  )

  return <PrivacyContext.Provider value={value}>{children}</PrivacyContext.Provider>
}

export function usePrivacy(): PrivacyContextValue {
  const ctx = useContext(PrivacyContext)
  if (!ctx) throw new Error('usePrivacy must be used inside PrivacyProvider')
  return ctx
}
