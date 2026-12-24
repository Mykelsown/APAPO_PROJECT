import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import type { PaymentStatus, PreviewResponse, Recipient } from '@apapo/shared'

export interface OnboardingDraft {
  phone: string
  bvn: string
}

export interface SplitPayDraft {
  amountText: string
  recipient?: Recipient
  recipientLabel: string
  preview?: PreviewResponse
  idempotencyKey?: string
  paymentId?: string
  result?: PaymentStatus
}

export interface BankLinkDraft {
  selectedBank: string
  linkedAccountNumber: string
  errorMessage: string
}

interface FlowContextValue {
  onboarding: OnboardingDraft
  setOnboarding: (updater: (prev: OnboardingDraft) => OnboardingDraft) => void
  resetOnboarding: () => void
  splitPay: SplitPayDraft
  setSplitPay: (updater: (prev: SplitPayDraft) => SplitPayDraft) => void
  resetSplitPay: () => void
  bankLink: BankLinkDraft
  setBankLink: (updater: (prev: BankLinkDraft) => BankLinkDraft) => void
  resetBankLink: () => void
  revokedThisSession: { bank_name: string; masked_number: string }[]
  addRevokedThisSession: (entry: { bank_name: string; masked_number: string }) => void
  removeRevokedThisSession: (bankName: string) => void
  resetRevokedThisSession: () => void
}

const initialOnboarding: OnboardingDraft = { phone: '', bvn: '' }
const initialSplitPay: SplitPayDraft = { amountText: '', recipientLabel: '' }
const initialBankLink: BankLinkDraft = { selectedBank: '', linkedAccountNumber: '', errorMessage: '' }

const FlowContext = createContext<FlowContextValue | null>(null)

export function FlowProvider({ children }: { children: ReactNode }) {
  const [onboarding, setOnboardingState] = useState<OnboardingDraft>(initialOnboarding)
  const [splitPay, setSplitPayState] = useState<SplitPayDraft>(initialSplitPay)
  const [bankLink, setBankLinkState] = useState<BankLinkDraft>(initialBankLink)
  const [revokedThisSession, setRevokedThisSession] = useState<{ bank_name: string; masked_number: string }[]>([])

  const setOnboarding = useCallback((updater: (prev: OnboardingDraft) => OnboardingDraft) => setOnboardingState(updater), [])
  const resetOnboarding = useCallback(() => setOnboardingState(initialOnboarding), [])
  const setSplitPay = useCallback((updater: (prev: SplitPayDraft) => SplitPayDraft) => setSplitPayState(updater), [])
  const resetSplitPay = useCallback(() => setSplitPayState(initialSplitPay), [])
  const setBankLink = useCallback((updater: (prev: BankLinkDraft) => BankLinkDraft) => setBankLinkState(updater), [])
  const resetBankLink = useCallback(() => setBankLinkState(initialBankLink), [])
  const addRevokedThisSession = useCallback((entry: { bank_name: string; masked_number: string }) => {
    setRevokedThisSession((prev) => [...prev.filter((r) => r.bank_name !== entry.bank_name), entry])
  }, [])
  const removeRevokedThisSession = useCallback((bankName: string) => {
    setRevokedThisSession((prev) => prev.filter((r) => r.bank_name !== bankName))
  }, [])
  const resetRevokedThisSession = useCallback(() => setRevokedThisSession([]), [])

  const value = useMemo(
    () => ({
      onboarding,
      setOnboarding,
      resetOnboarding,
      splitPay,
      setSplitPay,
      resetSplitPay,
      bankLink,
      setBankLink,
      resetBankLink,
      revokedThisSession,
      addRevokedThisSession,
      removeRevokedThisSession,
      resetRevokedThisSession,
    }),
    [
      onboarding,
      setOnboarding,
      resetOnboarding,
      splitPay,
      setSplitPay,
      resetSplitPay,
      bankLink,
      setBankLink,
      resetBankLink,
      revokedThisSession,
      addRevokedThisSession,
      removeRevokedThisSession,
      resetRevokedThisSession,
    ],
  )

  return <FlowContext.Provider value={value}>{children}</FlowContext.Provider>
}

export function useFlow(): FlowContextValue {
  const ctx = useContext(FlowContext)
  if (!ctx) throw new Error('useFlow must be used inside FlowProvider')
  return ctx
}
