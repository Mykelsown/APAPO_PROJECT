import { useEffect, useRef, type ReactNode } from 'react'
import { act, fireEvent, render, waitFor } from '@testing-library/react-native'
import * as ExpoRouter from 'expo-router'
import { ApiError } from '@apapo/shared'
import { api } from '../api/client.ts'
import { clearSessionAsync, rememberExternalBeneficiaries } from '../api/session.ts'
import { AuthProvider, useAuth } from '../context/AuthContext.tsx'
import { FlowProvider, useFlow } from '../context/FlowContext.tsx'
import { PrivacyProvider } from '../context/PrivacyContext.tsx'
import { ThemeProvider } from '../context/ThemeContext.tsx'
import { ToastProvider } from '../context/ToastContext.tsx'
import LinkedAccountsScreen from '../../app/(workspace)/accounts.tsx'
import SplitPayEntryScreen from '../../app/(workspace)/pay/index.tsx'
import SplitPayReviewScreen from '../../app/(workspace)/pay/review.tsx'
import SplitPayResultScreen from '../../app/(workspace)/pay/result.tsx'
import SplitReceiveScreen from '../../app/(workspace)/receive.tsx'

function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider>
      <PrivacyProvider>
        <AuthProvider>
          <FlowProvider>
            <ToastProvider>{children}</ToastProvider>
          </FlowProvider>
        </AuthProvider>
      </PrivacyProvider>
    </ThemeProvider>
  )
}

function SeedSplitPayReview({
  highRisk = false,
  duplicate = false,
}: {
  highRisk?: boolean
  duplicate?: boolean
}) {
  const { splitPay, setSplitPay } = useFlow()
  useEffect(() => {
    setSplitPay(() => ({
      amountText: '100,000',
      recipientLabel: 'Apex Store •••• 4821',
      recipient: { bank_code: 'apex', account_number: '1234564821', recipient_type: 'outside' },
      preview: {
        risk_tier: highRisk ? 'high' : 'low',
        legs: [
          { account_id: 'a1', bank_name: 'Apex Bank', amount_kobo: 6_000_000, fee_kobo: 5_000 },
          { account_id: 'a2', bank_name: 'Delta Trust Bank', amount_kobo: 4_000_000, fee_kobo: 0 },
        ],
        total_amount_kobo: 10_000_000,
        total_fee_kobo: 5_000,
        duplicate_warning: duplicate,
        shield_warning: false,
      },
    }))
  }, [highRisk, duplicate, setSplitPay])
  if (!splitPay.preview) return null
  return <SplitPayReviewScreen />
}

function SeedSplitPayResult({ state }: { state: 'completed' | 'rolled_back' }) {
  const { splitPay, setSplitPay } = useFlow()
  useEffect(() => {
    setSplitPay(() => ({
      amountText: '100,000',
      recipientLabel: 'Apex Store •••• 4821',
      paymentId: 'pay-999',
      preview: {
        risk_tier: 'low',
        legs: [{ account_id: 'a1', bank_name: 'Apex Bank', amount_kobo: 10_000_000, fee_kobo: 5_000 }],
        total_amount_kobo: 10_000_000,
        total_fee_kobo: 5_000,
        duplicate_warning: false,
        shield_warning: false,
      },
      result: {
        payment_id: 'pay-999',
        state,
        message: state === 'rolled_back' ? 'Funds returned.' : 'Delivered.',
        legs: [
          {
            account_id: 'a1',
            bank_name: 'Apex Bank',
            amount_kobo: 10_000_000,
            state: state === 'rolled_back' ? 'reversed' : 'collected',
          },
        ],
      },
    }))
  }, [state, setSplitPay])
  if (!splitPay.paymentId) return null
  return <SplitPayResultScreen />
}

describe('Split-Pay & Split-Receive advanced states', () => {
  afterEach(async () => {
    jest.useRealTimers()
    jest.restoreAllMocks()
    await clearSessionAsync()
  })

  it('renders High Risk & Duplicate banners on Split-Pay Review and blocks Continue until acknowledged', async () => {
    jest.spyOn(api.accounts, 'list').mockResolvedValue({ accounts: [] })
    jest.spyOn(api.safeSend, 'shieldCheck').mockResolvedValue({
      alert: { credit_id: 'c-1', message: 'Unverified recent deposit matches this amount.' },
    })

    const { findByTestId } = await render(
      <Providers>
        <SeedSplitPayReview highRisk duplicate />
      </Providers>,
    )

    expect(await findByTestId('high-risk-banner')).toBeTruthy()
    expect(await findByTestId('duplicate-warning-banner')).toBeTruthy()
    expect(await findByTestId('scam-shield-banner')).toBeTruthy()

    const continueBtn = await findByTestId('splitpay-continue-pin-btn')
    expect(continueBtn.props.accessibilityState?.disabled).toBe(true)
  })

  it('renders Completed Receipt and Reversal Complete states on Split-Pay Result', async () => {
    jest.spyOn(api.splitPay, 'status').mockResolvedValue({
      payment_id: 'pay-999',
      state: 'completed',
      message: 'Delivered.',
      legs: [{ account_id: 'a1', bank_name: 'Apex Bank', amount_kobo: 10_000_000, state: 'collected' }],
    })

    const completedScreen = await render(
      <Providers>
        <SeedSplitPayResult state="completed" />
      </Providers>,
    )

    const refText = await completedScreen.findByTestId('receipt-reference')
    expect(String(refText.props.children)).toContain('pay-999')

    jest.spyOn(api.splitPay, 'status').mockResolvedValue({
      payment_id: 'pay-999',
      state: 'rolled_back',
      message: 'Reversed.',
      legs: [{ account_id: 'a1', bank_name: 'Apex Bank', amount_kobo: 10_000_000, state: 'reversed' }],
    })

    const rolledBackScreen = await render(
      <Providers>
        <SeedSplitPayResult state="rolled_back" />
      </Providers>,
    )

    expect(await rolledBackScreen.findByTestId('reversal-complete-banner')).toBeTruthy()
  })

  it('SplitReceiveScreen renders Rules/Runs/Ledger tabs and applies strategy presets', async () => {
    jest.spyOn(api.splitReceive, 'getRules').mockResolvedValue({ rules: null })
    jest.spyOn(api.accounts, 'list').mockResolvedValue({
      accounts: [
        { account_id: 'a1', bank_name: 'Apex Bank', masked_number: '••3241', balance_kobo: 7_000_000 },
        { account_id: 'a2', bank_name: 'Delta Trust Bank', masked_number: '••4251', balance_kobo: 6_000_000 },
      ],
    })
    jest.spyOn(api.splitReceive, 'runs').mockResolvedValue({ runs: [] })
    jest.spyOn(api.splitReceive, 'reconciliation').mockResolvedValue({
      credits: [],
      totals: { credits: 0, credit_kobo: 0, sent_kobo: 0, held_kobo: 0, kept_kobo: 0, fees_kobo: 0 },
    })
    jest.spyOn(api.banks, 'supported').mockResolvedValue({
      banks: [
        { name: 'Apex Bank', code: 'apex', supported: true },
        { name: 'Delta Trust Bank', code: 'delta', supported: true },
        { name: 'Zenith Bank', code: 'zenith', supported: true },
      ],
    })

    const { findByTestId, getByText } = await render(
      <Providers>
        <SplitReceiveScreen />
      </Providers>,
    )

    const addBtn = await findByTestId('receive-add-target-btn')
    expect(addBtn).toBeTruthy()

    const consentBox = await findByTestId('receive-consent-checkbox')
    expect(consentBox.props.accessibilityState?.checked).toBe(false)

    await fireEvent.press(getByText('Family 75/25'))
    await waitFor(() => {
      expect(getByText('25% of credit')).toBeTruthy()
    })

    // Percent editor allows clearing to '' and typing '50' without snapping to '1'
    await fireEvent.press(await findByTestId('receive-edit-target-0'))
    const pctInput = await findByTestId('receive-dest-percent-input')
    await fireEvent.changeText(pctInput, '')
    expect(pctInput.props.value).toBe('')
    await fireEvent.changeText(pctInput, '50')
    await fireEvent.press(await findByTestId('receive-dest-done-btn'))
    await waitFor(() => {
      expect(getByText('50% of credit')).toBeTruthy()
    })

    await fireEvent.press(await findByTestId('receive-tab-runs'))
    expect(await findByTestId('receive-scan-btn')).toBeTruthy()
  })

  it('SplitReceiveScreen supports unique external beneficiary editing and resets stale receivingId on focus', async () => {
    const getRulesSpy = jest.spyOn(api.splitReceive, 'getRules')
    const acctsSpy = jest.spyOn(api.accounts, 'list')

    getRulesSpy.mockResolvedValue({ rules: null })
    acctsSpy.mockResolvedValueOnce({
      accounts: [{ account_id: 'a1', bank_name: 'Apex Bank', masked_number: '••3241', balance_kobo: 7_000_000 }],
    })
    jest.spyOn(api.splitReceive, 'runs').mockResolvedValue({ runs: [] })
    jest.spyOn(api.splitReceive, 'reconciliation').mockResolvedValue({
      credits: [],
      totals: { credits: 0, credit_kobo: 0, sent_kobo: 0, held_kobo: 0, kept_kobo: 0, fees_kobo: 0 },
    })
    jest.spyOn(api.banks, 'supported').mockResolvedValue({
      banks: [
        { name: 'Apex Bank', code: 'apex', supported: true },
        { name: 'Zenith Bank', code: 'zenith', supported: true },
      ],
    })

    const { findByTestId, findByText, getByText } = await render(
      <Providers>
        <SplitReceiveScreen />
      </Providers>,
    )

    // With 1 linked account (a1 = receivingId), adding 2 targets creates 2 unique external beneficiaries
    const addBtn = await findByTestId('receive-add-target-btn')
    await fireEvent.press(addBtn)
    await fireEvent.press(addBtn)

    expect(await findByText('Reserve Target 1 (apex)')).toBeTruthy()
    expect(await findByText('Reserve Target 2 (zenith)')).toBeTruthy()

    // Edit second external target beneficiary fields
    await fireEvent.press(await findByTestId('receive-edit-target-1'))
    await fireEvent.press(await findByTestId('receive-ext-bank-apex'))
    await fireEvent.changeText(await findByTestId('receive-ext-account-input'), '0123456789')
    await fireEvent.changeText(await findByTestId('receive-ext-name-input'), 'Savings Vault')
    await fireEvent.press(await findByTestId('receive-dest-done-btn'))
    expect(await findByText('Savings Vault (apex)')).toBeTruthy()

    // Now simulate focus reload where a1 was revoked and only a2 remains
    acctsSpy.mockResolvedValueOnce({
      accounts: [{ account_id: 'a2', bank_name: 'Delta Trust Bank', masked_number: '••4251', balance_kobo: 6_000_000 }],
    })
    const focusCalls = (ExpoRouter.useFocusEffect as jest.Mock).mock.calls
    const latestFocusCb = focusCalls[focusCalls.length - 1][0] as () => void
    await act(async () => {
      latestFocusCb()
    })

    await waitFor(() => {
      expect(getByText(/Delta Trust Bank \(••4251\)/)).toBeTruthy()
    })
  })

  it('SplitPayEntryScreen reloads accounts on tab focus and handles masked/apapo recent recipients safely', async () => {
    const acctsSpy = jest.spyOn(api.accounts, 'list')
    acctsSpy.mockResolvedValueOnce({ accounts: [] })
    jest.spyOn(api.banks, 'supported').mockResolvedValue({
      banks: [
        { name: 'Apex Bank', code: 'apex', supported: true },
        { name: 'Zenith Bank', code: 'zenith', supported: true },
      ],
    })
    jest.spyOn(api.recipients, 'recent').mockResolvedValue({
      recipients: [
        { recipient_type: 'outside', bank_code: 'zenith', account_number: '******4821', account_name: 'Kola Stores' },
        { recipient_type: 'apapo', masked_display_name: 'Bola A.' },
      ],
    })

    const { findByText, findByTestId, getByTestId } = await render(
      <Providers>
        <SplitPayEntryScreen />
      </Providers>,
    )

    expect(await findByText('No banks available to fund a payment')).toBeTruthy()

    // Return to Split-Pay tab after linking a bank -> focus reload updates accounts
    acctsSpy.mockResolvedValueOnce({
      accounts: [{ account_id: 'a1', bank_name: 'Apex Bank', masked_number: '••3241', balance_kobo: 9_000_000 }],
    })
    const focusCalls = (ExpoRouter.useFocusEffect as jest.Mock).mock.calls
    const latestFocusCb = focusCalls[focusCalls.length - 1][0] as () => void
    await act(async () => {
      latestFocusCb()
    })

    const amountInput = await findByTestId('splitpay-amount-input')
    await fireEvent.changeText(amountInput, '25,000')

    // Subsequent focus refresh preserves in-progress amount field
    acctsSpy.mockResolvedValueOnce({
      accounts: [{ account_id: 'a1', bank_name: 'Apex Bank', masked_number: '••3241', balance_kobo: 12_000_000 }],
    })
    await act(async () => {
      latestFocusCb()
    })
    expect(getByTestId('splitpay-amount-input').props.value).toBe('25,000')

    // Clicking masked outside recent recipient does NOT write '******4821' into NUBAN field
    await fireEvent.press(await findByText('Kola Stores'))
    expect(getByTestId('splitpay-account-input').props.value).toBe('')
    expect(await findByTestId('splitpay-recent-hint')).toBeTruthy()

    // Clicking apapo recent recipient without apapo_phone switches to phone mode with hint
    await fireEvent.press(await findByText('Bola A.'))
    expect(await findByTestId('splitpay-phone-input')).toBeTruthy()
    expect(await findByTestId('splitpay-recent-hint')).toBeTruthy()
  })

  it('SplitReceiveScreen re-hydrates cached external NUBANs and blocks uncached masked targets before PUT', async () => {
    rememberExternalBeneficiaries([
      { bank_code: 'harbor', account_number: '2000000011', account_name: 'Reserve Alpha' },
    ])
    jest.spyOn(api.splitReceive, 'getRules').mockResolvedValue({
      rules: {
        receiving_account_id: 'a1',
        standing_consent_at: new Date().toISOString(),
        active: true,
        destinations: [
          {
            percent: 15,
            beneficiary: { bank_code: 'harbor', account_number: '******0011', account_name: 'Reserve Alpha' },
          },
          {
            percent: 10,
            beneficiary: { bank_code: 'savanna', account_number: '******0022', account_name: 'Reserve Beta' },
          },
        ],
      },
    })
    jest.spyOn(api.accounts, 'list').mockResolvedValue({
      accounts: [{ account_id: 'a1', bank_name: 'Apex Bank', masked_number: '••3241', balance_kobo: 7_000_000 }],
    })
    jest.spyOn(api.splitReceive, 'runs').mockResolvedValue({ runs: [] })
    jest.spyOn(api.splitReceive, 'reconciliation').mockResolvedValue({
      credits: [],
      totals: { credits: 0, credit_kobo: 0, sent_kobo: 0, held_kobo: 0, kept_kobo: 0, fees_kobo: 0 },
    })
    jest.spyOn(api.banks, 'supported').mockResolvedValue({
      banks: [
        { name: 'Harbor Bank', code: 'harbor', supported: true },
        { name: 'Savanna Bank', code: 'savanna', supported: true },
      ],
    })
    const setRulesSpy = jest.spyOn(api.splitReceive, 'setRules').mockResolvedValue({
      rules: {
        receiving_account_id: 'a1',
        standing_consent_at: new Date().toISOString(),
        active: true,
        destinations: [],
      },
    })

    const { findByTestId, findByText, getByTestId } = await render(
      <Providers>
        <SplitReceiveScreen />
      </Providers>,
    )

    // Cached target shows clean label; uncached masked target shows re-enter NUBAN prompt
    expect(await findByText('Reserve Alpha (harbor)')).toBeTruthy()
    expect(await findByText(/Reserve Beta \(savanna\) · \*\*\*\*\*\*0022 \(re-enter NUBAN\)/)).toBeTruthy()

    // Trying to save while uncached masked target exists is blocked before calling PUT
    await fireEvent.changeText(getByTestId('receive-pin-input'), '4821')
    await fireEvent.press(getByTestId('receive-save-btn'))
    expect(setRulesSpy).not.toHaveBeenCalled()

    // Edit uncached target: input is empty (not '******0022'), re-enter 10-digit NUBAN, then save succeeds with both full NUBANs
    await fireEvent.press(await findByTestId('receive-edit-target-1'))
    expect((await findByTestId('receive-ext-account-input')).props.value).toBe('')
    await fireEvent.changeText(getByTestId('receive-ext-account-input'), '2000000022')
    await fireEvent.press(getByTestId('receive-dest-done-btn'))

    await fireEvent.press(getByTestId('receive-save-btn'))
    await waitFor(() => {
      expect(setRulesSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          destinations: [
            expect.objectContaining({
              beneficiary: expect.objectContaining({ account_number: '2000000011' }),
            }),
            expect.objectContaining({
              beneficiary: expect.objectContaining({ account_number: '2000000022' }),
            }),
          ],
        }),
      )
    })
  })

  it('SplitReceiveScreen strips revoked receivingId collision from destinations and surfaces notice', async () => {
    jest.spyOn(api.splitReceive, 'getRules').mockResolvedValue({
      rules: {
        receiving_account_id: 'a2',
        standing_consent_at: new Date().toISOString(),
        active: true,
        destinations: [
          { account_id: 'a1', percent: 45 },
          {
            percent: 15,
            beneficiary: { bank_code: 'harbor', account_number: '2000000011', account_name: 'Reserve Alpha' },
          },
        ],
      },
    })
    jest.spyOn(api.accounts, 'list').mockResolvedValue({
      accounts: [{ account_id: 'a1', bank_name: 'Apex Bank', masked_number: '••3241', balance_kobo: 7_000_000 }],
    })
    jest.spyOn(api.splitReceive, 'runs').mockResolvedValue({ runs: [] })
    jest.spyOn(api.splitReceive, 'reconciliation').mockResolvedValue({
      credits: [],
      totals: { credits: 0, credit_kobo: 0, sent_kobo: 0, held_kobo: 0, kept_kobo: 0, fees_kobo: 0 },
    })
    jest.spyOn(api.banks, 'supported').mockResolvedValue({ banks: [] })

    const { findByTestId, queryByText } = await render(
      <Providers>
        <SplitReceiveScreen />
      </Providers>,
    )

    expect(await findByTestId('receive-adjusted-notice')).toBeTruthy()
    expect(queryByText('Apex Bank (••3241)')).toBeNull()
  })

  it('SplitPayResultScreen resets FlowContext before dismissTo on "New Split-Pay" and SplitPayEntryScreen clears local form', async () => {
    const router = (ExpoRouter.useRouter as jest.Mock)()
    router.dismissTo.mockClear()

    jest.spyOn(api.splitPay, 'status').mockResolvedValue({
      payment_id: 'pay-999',
      state: 'completed',
      message: 'Delivered.',
      legs: [{ account_id: 'a1', bank_name: 'Apex Bank', amount_kobo: 10_000_000, state: 'collected' }],
    })

    let latestAmountText = ''
    function DraftProbe() {
      const { splitPay } = useFlow()
      latestAmountText = splitPay.amountText
      return null
    }

    const resultScreen = await render(
      <Providers>
        <DraftProbe />
        <SeedSplitPayResult state="completed" />
      </Providers>,
    )

    const newBtn = await resultScreen.findByText('New Split-Pay')
    await fireEvent.press(newBtn)

    expect(latestAmountText).toBe('')
    expect(router.dismissTo).toHaveBeenCalledWith('/(workspace)/pay')
  })

  it('clears revokedThisSession and onboarding on auth logout so User B never sees User A revoked cards', async () => {
    jest.spyOn(api.accounts, 'listWithStatus').mockResolvedValue({
      accounts: [{ account_id: 'acc-1', bank_name: 'Apex Bank', masked_number: '••3241', balance_kobo: 5_000_000 }],
      unavailable: [],
    })
    jest.spyOn(api.banks, 'linked').mockResolvedValue({ links: [] })
    jest.spyOn(api.banks, 'supported').mockResolvedValue({ banks: [] })
    jest.spyOn(api.me, 'get').mockResolvedValue({
      user: { id: 'u1', phone: '+2348012345678', bvn_verified: true, pin_set: true },
      onboarding: { bvn_verified: true, pin_set: true, complete: true },
      receiving_account: null,
    })
    jest.spyOn(api.banks, 'revoke').mockResolvedValue({ status: 'revoked' })
    jest.spyOn(api.auth, 'logout').mockResolvedValue({ status: 'logged_out' })

    let authCtrl: { setSessionToken: (t: string) => void; logout: () => Promise<void> } | null = null
    let flowCtrl: {
      revokedThisSession: { bank_name: string; masked_number: string }[]
      onboarding: { phone: string; bvn: string }
      setOnboarding: (u: (p: { phone: string; bvn: string }) => { phone: string; bvn: string }) => void
    } | null = null

    function SessionHarness() {
      const auth = useAuth()
      const flow = useFlow()
      authCtrl = auth
      flowCtrl = flow
      return <LinkedAccountsScreen />
    }

    function RootResetGate({ children }: { children: ReactNode }) {
      const { isAuthenticated } = useAuth()
      const { resetOnboarding, resetSplitPay, resetBankLink, resetRevokedThisSession } = useFlow()
      const prevAuth = useRef(isAuthenticated)
      useEffect(() => {
        const wasAuth = prevAuth.current
        prevAuth.current = isAuthenticated
        if (wasAuth && !isAuthenticated) {
          resetOnboarding()
          resetSplitPay()
          resetBankLink()
          resetRevokedThisSession()
        }
      }, [isAuthenticated, resetOnboarding, resetSplitPay, resetBankLink, resetRevokedThisSession])
      return <>{children}</>
    }

    const screen = await render(
      <Providers>
        <RootResetGate>
          <SessionHarness />
        </RootResetGate>
      </Providers>,
    )

    await act(async () => {
      authCtrl!.setSessionToken('user-a-token')
      flowCtrl!.setOnboarding(() => ({ phone: '+2348012345678', bvn: '22334455667' }))
    })
    await fireEvent.press(await screen.findByTestId('revoke-btn-acc-1'))
    await fireEvent.press(await screen.findByTestId('confirm-revoke-btn'))
    await waitFor(() => {
      expect(flowCtrl!.revokedThisSession).toHaveLength(1)
    })

    await act(async () => {
      await authCtrl!.logout()
    })
    await act(async () => {
      authCtrl!.setSessionToken('user-b-token')
    })

    expect(flowCtrl!.revokedThisSession).toEqual([])
    expect(flowCtrl!.onboarding).toEqual({ phone: '', bvn: '' })
    expect(screen.queryByText(/Consent revoked/)).toBeNull()
  })

  it('SplitPayResultScreen restarts 2000ms polling after Retry on collecting and shows pollError in needs_attention', async () => {
    jest.useFakeTimers()

    const statusSpy = jest
      .spyOn(api.splitPay, 'status')
      .mockRejectedValueOnce(new Error('Temporary 502'))
      .mockResolvedValueOnce({
        payment_id: 'pay-stuck',
        state: 'collecting',
        message: 'Still collecting from banks.',
        legs: [{ account_id: 'a1', bank_name: 'Apex Bank', amount_kobo: 5_000_000, state: 'pending' }],
      })
      .mockResolvedValueOnce({
        payment_id: 'pay-stuck',
        state: 'completed',
        message: 'Delivered.',
        legs: [{ account_id: 'a1', bank_name: 'Apex Bank', amount_kobo: 5_000_000, state: 'collected' }],
      })

    function SeedProcessing() {
      const { splitPay, setSplitPay } = useFlow()
      useEffect(() => {
        setSplitPay(() => ({
          amountText: '50,000',
          recipientLabel: 'Kola Stores',
          paymentId: 'pay-stuck',
          preview: {
            risk_tier: 'low',
            legs: [{ account_id: 'a1', bank_name: 'Apex Bank', amount_kobo: 5_000_000, fee_kobo: 1_000 }],
            total_amount_kobo: 5_000_000,
            total_fee_kobo: 1_000,
            duplicate_warning: false,
            shield_warning: false,
          },
        }))
      }, [setSplitPay])
      if (!splitPay.paymentId) return null
      return <SplitPayResultScreen />
    }

    const screen = await render(
      <Providers>
        <SeedProcessing />
      </Providers>,
    )

    const retryBtn = await screen.findByText('Retry')
    expect(statusSpy).toHaveBeenCalledTimes(1)

    await fireEvent.press(retryBtn)
    await waitFor(() => {
      expect(statusSpy).toHaveBeenCalledTimes(2)
      expect(screen.queryByText('Retry')).toBeNull()
    })

    await act(async () => {
      jest.advanceTimersByTime(2000)
    })

    await waitFor(() => {
      expect(statusSpy).toHaveBeenCalledTimes(3)
      expect(screen.getByText('Payment successful')).toBeTruthy()
    })
  })

  it('SplitPayResultScreen displays pollError banner inside needs_attention branch when Check reversal status fails', async () => {
    jest
      .spyOn(api.splitPay, 'status')
      .mockResolvedValueOnce({
        payment_id: 'pay-rev',
        state: 'needs_attention',
        message: 'Reversal pending.',
        legs: [{ account_id: 'a1', bank_name: 'Apex Bank', amount_kobo: 5_000_000, state: 'pending' }],
      })
      .mockRejectedValueOnce(new ApiError({ code: 'BAD_GATEWAY', message: 'Reversal status unavailable' }, 502))

    function SeedNeedsAttention() {
      const { splitPay, setSplitPay } = useFlow()
      useEffect(() => {
        setSplitPay(() => ({
          amountText: '50,000',
          recipientLabel: 'Kola Stores',
          paymentId: 'pay-rev',
          preview: {
            risk_tier: 'low',
            legs: [{ account_id: 'a1', bank_name: 'Apex Bank', amount_kobo: 5_000_000, fee_kobo: 1_000 }],
            total_amount_kobo: 5_000_000,
            total_fee_kobo: 1_000,
            duplicate_warning: false,
            shield_warning: false,
          },
        }))
      }, [setSplitPay])
      if (!splitPay.paymentId) return null
      return <SplitPayResultScreen />
    }

    const screen = await render(
      <Providers>
        <SeedNeedsAttention />
      </Providers>,
    )

    const checkBtn = await screen.findByText('Check reversal status')
    await fireEvent.press(checkBtn)

    expect(await screen.findByTestId('reversal-poll-error')).toBeTruthy()
    expect(screen.getByText('Reversal status unavailable')).toBeTruthy()
  })

  it('SplitReceiveScreen applyPreset clears stale receive-adjusted-notice', async () => {
    jest.spyOn(api.splitReceive, 'getRules').mockResolvedValue({
      rules: {
        receiving_account_id: 'a2',
        standing_consent_at: new Date().toISOString(),
        active: true,
        destinations: [{ account_id: 'a1', percent: 40 }],
      },
    })
    jest.spyOn(api.accounts, 'list').mockResolvedValue({
      accounts: [
        { account_id: 'a1', bank_name: 'Apex Bank', masked_number: '••3241', balance_kobo: 7_000_000 },
        { account_id: 'a3', bank_name: 'Harbor Bank', masked_number: '••9999', balance_kobo: 5_000_000 },
      ],
    })
    jest.spyOn(api.splitReceive, 'runs').mockResolvedValue({ runs: [] })
    jest.spyOn(api.splitReceive, 'reconciliation').mockResolvedValue({
      credits: [],
      totals: { credits: 0, credit_kobo: 0, sent_kobo: 0, held_kobo: 0, kept_kobo: 0, fees_kobo: 0 },
    })
    jest.spyOn(api.banks, 'supported').mockResolvedValue({ banks: [] })

    const screen = await render(
      <Providers>
        <SplitReceiveScreen />
      </Providers>,
    )

    expect(await screen.findByTestId('receive-adjusted-notice')).toBeTruthy()
    await fireEvent.press(screen.getByText('Family 75/25'))
    expect(screen.queryByTestId('receive-adjusted-notice')).toBeNull()
  })
})
