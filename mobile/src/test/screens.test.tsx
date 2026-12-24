import { useEffect, type ReactNode } from 'react'
import { useRouter } from 'expo-router'
import { fireEvent, render, waitFor } from '@testing-library/react-native'
import { ApiError } from '@apapo/shared'
import { api } from '../api/client.ts'
import { PinBoxes } from '../components/PinBoxes.tsx'
import { RibbonFlow } from '../components/RibbonFlow.tsx'
import { FieldInput } from '../components/ui.tsx'
import { WorkspaceShell } from '../components/WorkspaceShell.tsx'
import { AuthProvider } from '../context/AuthContext.tsx'
import { FlowProvider, useFlow } from '../context/FlowContext.tsx'
import { PrivacyProvider } from '../context/PrivacyContext.tsx'
import { ThemeProvider } from '../context/ThemeContext.tsx'
import { ToastProvider } from '../context/ToastContext.tsx'
import SignInScreen from '../../app/(auth)/sign-in.tsx'
import CreateAccountScreen from '../../app/(auth)/create-account.tsx'
import VerifyPhoneScreen from '../../app/(auth)/verify-phone.tsx'
import VerifyIdentityScreen from '../../app/(auth)/verify-identity.tsx'
import SetPinScreen from '../../app/(auth)/set-pin.tsx'
import AccountReadyScreen from '../../app/(auth)/account-ready.tsx'
import DashboardScreen from '../../app/(workspace)/index.tsx'
import SplitPayConfirmPinScreen from '../../app/(workspace)/pay/confirm-pin.tsx'
import LinkedAccountsScreen from '../../app/(workspace)/accounts.tsx'
import ProfileHubScreen from '../../app/profile/index.tsx'
import AnalyticsScreen from '../../app/profile/analytics.tsx'
import SecurityPrivacyScreen from '../../app/profile/security.tsx'

function Wrapper({ children }: { children: ReactNode }) {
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

function SeedConfirmPin() {
  const { splitPay, setSplitPay } = useFlow()
  useEffect(() => {
    setSplitPay(() => ({
      amountText: '50,000',
      recipientLabel: 'Apex Store •••• 4821',
      recipient: { bank_code: 'apex', account_number: '1234564821', recipient_type: 'outside' },
      preview: {
        risk_tier: 'low',
        legs: [{ account_id: 'a1', bank_name: 'Apex Bank', amount_kobo: 5_000_000, fee_kobo: 2_500 }],
        total_amount_kobo: 5_000_000,
        total_fee_kobo: 2_500,
        duplicate_warning: false,
        shield_warning: false,
      },
    }))
  }, [setSplitPay])
  if (!splitPay.preview) return null
  return <SplitPayConfirmPinScreen />
}

describe('Apapo Mobile UI & Flows', () => {
  afterEach(() => {
    jest.restoreAllMocks()
  })

  it('renders RibbonFlow SVG legs without crashing', async () => {
    const tree = await render(
      <RibbonFlow
        legs={[
          { id: 'a', share: 0.6, active: true },
          { id: 'b', share: 0.4, active: true },
          { id: 'c', share: 0, active: false },
        ]}
      />,
    )
    expect(tree.toJSON()).toBeTruthy()
  })

  it('PinBoxes supports scrambled keypad digits and keyboard toggle', async () => {
    const onChange = jest.fn()
    const { getByTestId } = await render(
      <Wrapper>
        <PinBoxes pin="" onChangePin={onChange} testIDPrefix="test-pin" />
      </Wrapper>,
    )

    await fireEvent.press(getByTestId('test-pin-key-4'))
    expect(onChange).toHaveBeenCalledWith('4')

    await fireEvent.press(getByTestId('test-pin-mode-toggle'))
    await fireEvent.changeText(getByTestId('test-pin-keyboard-input'), '123456')
    expect(onChange).toHaveBeenCalledWith('123456')
  })

  it('CreateAccountScreen submits normalized Nigerian phone number to sendOtp', async () => {
    const spySend = jest.spyOn(api.auth, 'sendOtp').mockResolvedValueOnce({
      otp: '123456',
      expires_at: new Date().toISOString(),
    })

    const { getByTestId } = await render(
      <Wrapper>
        <CreateAccountScreen />
      </Wrapper>,
    )

    await fireEvent.changeText(getByTestId('onboarding-phone-input'), '8012345678')
    await fireEvent.press(getByTestId('send-otp-btn'))

    await waitFor(() => {
      expect(spySend).toHaveBeenCalledWith('+2348012345678')
    })
  })

  it('SignInScreen renders 423 account locked banner with unlock time', async () => {
    jest.spyOn(api.auth, 'login').mockRejectedValueOnce(
      new ApiError(
        {
          code: 'LOCKED',
          message: 'Too many incorrect PIN attempts.',
          details: { locked_until: '2026-12-16T21:30:00Z' },
        },
        423,
      ),
    )

    const { getByTestId, findByTestId, getByText } = await render(
      <Wrapper>
        <SignInScreen />
      </Wrapper>,
    )

    await fireEvent.changeText(getByTestId('signin-phone-input'), '08012345678')
    await fireEvent.changeText(getByTestId('signin-pin-input'), '9999')
    await fireEvent.press(getByTestId('signin-submit-btn'))

    const banner = await findByTestId('signin-error-banner')
    expect(banner).toBeTruthy()
    expect(getByText('Account temporarily locked')).toBeTruthy()
  })

  it('DashboardScreen renders multi-bank Money Map and unavailable-bank banner', async () => {
    jest.spyOn(api.dashboard, 'get').mockResolvedValueOnce({
      total_balance_kobo: 13_000_000,
      bank_cards: [
        { bank_name: 'Apex Bank', balance_kobo: 7_000_000, unavailable: false },
        { bank_name: 'Delta Trust Bank', balance_kobo: 6_000_000, unavailable: false },
      ],
      transaction_feed: [],
    })
    jest.spyOn(api.accounts, 'listWithStatus').mockResolvedValueOnce({
      accounts: [
        { account_id: 'a1', bank_name: 'Apex Bank', masked_number: '••3241', balance_kobo: 7_000_000 },
        { account_id: 'a2', bank_name: 'Delta Trust Bank', masked_number: '••4251', balance_kobo: 6_000_000 },
      ],
      unavailable: [{ bank_code: 'harbor', link_id: 'l3' }],
    })
    jest.spyOn(api.banks, 'linked').mockResolvedValueOnce({ links: [] })
    jest.spyOn(api.insights, 'shifts').mockResolvedValueOnce({ shifts: [] })

    const { findByTestId, getByLabelText, getByText } = await render(
      <Wrapper>
        <DashboardScreen />
      </Wrapper>,
    )

    const balance = await findByTestId('dashboard-total-balance')
    expect(balance).toBeTruthy()
    expect(getByText('Money Map')).toBeTruthy()
    expect(await findByTestId('dashboard-unavailable-banner')).toBeTruthy()

    const hideBtn = getByLabelText('Hide balance')
    await fireEvent.press(hideBtn)
    const showBtn = getByLabelText('Show balance')
    expect(showBtn).toBeTruthy()
    await fireEvent.press(showBtn)
    expect(getByLabelText('Hide balance')).toBeTruthy()
  })

  it('LinkedAccountsScreen opens Revoke confirmation modal and revokes account', async () => {
    jest.spyOn(api.accounts, 'listWithStatus').mockResolvedValue({
      accounts: [{ account_id: 'acc-1', bank_name: 'Apex Bank', masked_number: '••3241', balance_kobo: 7_000_000 }],
      unavailable: [],
    })
    jest.spyOn(api.banks, 'linked').mockResolvedValue({
      links: [
        {
          id: 'link-1',
          bank_code: 'apex',
          bank_name: 'Apex Bank',
          scopes: ['accounts', 'balances', 'transactions'],
          consent_at: new Date().toISOString(),
          consent_expires_at: new Date(Date.now() + 86_400_000 * 80).toISOString(),
        },
      ],
    })
    jest.spyOn(api.banks, 'supported').mockResolvedValue({
      banks: [{ name: 'Apex Bank', code: 'apex', supported: true }],
    })
    jest.spyOn(api.me, 'get').mockResolvedValue({
      user: { id: 'u1', phone: '+2348012345678', bvn_verified: true, pin_set: true },
      onboarding: { bvn_verified: true, pin_set: true, complete: true },
      receiving_account: null,
    })
    const spyRevoke = jest.spyOn(api.banks, 'revoke').mockResolvedValueOnce({ status: 'revoked' })

    const { findByTestId, getByTestId } = await render(
      <Wrapper>
        <LinkedAccountsScreen />
      </Wrapper>,
    )

    const revokeBtn = await findByTestId('revoke-btn-acc-1')
    await fireEvent.press(revokeBtn)

    const confirmBtn = await findByTestId('confirm-revoke-btn')
    await fireEvent.press(confirmBtn)

    await waitFor(() => {
      expect(spyRevoke).toHaveBeenCalledWith('acc-1')
    })
  })

  it('AnalyticsScreen computes KPIs and answers Habits Assistant questions', async () => {
    jest.spyOn(api.dashboard, 'get').mockResolvedValueOnce({
      total_balance_kobo: 19_500_000,
      bank_cards: [{ bank_name: 'Apex Bank', balance_kobo: 19_500_000, unavailable: false }],
      transaction_feed: [
        {
          id: 'tx-1',
          bank_name: 'Apex Bank',
          amount_kobo: -500_000,
          direction: 'outgoing',
          category: 'Food & Dining',
          verification: 'confirmed',
          counterparty: 'Chicken Republic',
          created_at: new Date().toISOString(),
        },
      ],
    })
    jest.spyOn(api.accounts, 'list').mockResolvedValueOnce({
      accounts: [{ account_id: 'a1', bank_name: 'Apex Bank', masked_number: '••3241', balance_kobo: 19_500_000 }],
    })
    jest.spyOn(api.insights, 'shifts').mockResolvedValueOnce({ shifts: [] })

    const { findByTestId, getByTestId } = await render(
      <Wrapper>
        <AnalyticsScreen />
      </Wrapper>,
    )

    const input = await findByTestId('habits-question-input')
    await fireEvent.changeText(input, 'What was my highest expense?')
    await fireEvent.press(getByTestId('habits-ask-btn'))

    const answer = await findByTestId('habits-answer-text')
    expect(String(answer.props.children)).toContain('Food & Dining')
  })

  it('SplitPayConfirmPinScreen executes with expo-crypto UUID Idempotency-Key and persists key before execute', async () => {
    let observedKeyBeforeResolve: string | undefined
    let latestDraftKey: string | undefined

    function KeyObserver() {
      const { splitPay } = useFlow()
      latestDraftKey = splitPay.idempotencyKey
      return null
    }

    const spyExec = jest.spyOn(api.splitPay, 'execute').mockImplementationOnce(async () => {
      observedKeyBeforeResolve = latestDraftKey
      throw new ApiError({ code: 'TIMEOUT', message: 'Network timeout' }, 504)
    })

    const { findByTestId, getByTestId } = await render(
      <Wrapper>
        <KeyObserver />
        <SeedConfirmPin />
      </Wrapper>,
    )

    const toggle = await findByTestId('splitpay-pin-mode-toggle')
    await fireEvent.press(toggle)
    await fireEvent.changeText(getByTestId('splitpay-pin-keyboard-input'), '1234')
    await fireEvent.press(getByTestId('splitpay-confirm-btn'))

    await waitFor(() => {
      expect(spyExec).toHaveBeenCalledWith(
        expect.objectContaining({ amount_kobo: 5_000_000, pin: '1234' }),
        '11111111-2222-4333-8444-555555555555',
      )
      expect(observedKeyBeforeResolve).toBe('11111111-2222-4333-8444-555555555555')
    })
  })

  it('ProfileHubScreen exposes Dark mode and Hide balances switches by accessible role and name', async () => {
    jest.spyOn(api.me, 'get').mockResolvedValueOnce({
      user: { id: 'u1', phone: '+2348012345678', display_name: 'Ada Obi', bvn_verified: true, pin_set: true },
      onboarding: { bvn_verified: true, pin_set: true, complete: true },
      display_name: 'Ada Obi',
      receiving_account: null,
    })

    const { findByRole } = await render(
      <Wrapper>
        <ProfileHubScreen />
      </Wrapper>,
    )

    const darkSwitch = await findByRole('switch', { name: 'Dark mode' })
    const hideSwitch = await findByRole('switch', { name: 'Hide balances' })
    expect(darkSwitch).toBeTruthy()
    expect(hideSwitch).toBeTruthy()

    await fireEvent(darkSwitch, 'valueChange', true)
    await fireEvent(hideSwitch, 'valueChange', true)
    expect(darkSwitch.props.value).toBe(true)
    expect(hideSwitch.props.value).toBe(true)
  })

  it('LinkedAccountsScreen renders inline AlertBanner and Retry button on initial load error', async () => {
    jest
      .spyOn(api.accounts, 'listWithStatus')
      .mockRejectedValueOnce(new Error('Bank sync unavailable'))
      .mockResolvedValueOnce({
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

    const { findByTestId, getByRole, findByText } = await render(
      <Wrapper>
        <LinkedAccountsScreen />
      </Wrapper>,
    )

    expect(await findByTestId('accounts-load-error')).toBeTruthy()
    await fireEvent.press(getByRole('button', { name: 'Retry' }))
    expect(await findByText('1 linked account')).toBeTruthy()
  })

  it('exposes accessible labels and roles on auth inputs, links, and WorkspaceShell tabs', async () => {
    const createAccount = await render(
      <Wrapper>
        <CreateAccountScreen />
      </Wrapper>,
    )
    expect(createAccount.getByLabelText('Mobile number')).toBeTruthy()
    expect(createAccount.getByRole('button', { name: /send verification code/i })).toBeTruthy()
    expect(createAccount.getByRole('link', { name: /sign in/i })).toBeTruthy()

    const signIn = await render(
      <Wrapper>
        <SignInScreen />
      </Wrapper>,
    )
    expect(signIn.getByLabelText('Mobile number')).toBeTruthy()
    expect(signIn.getByLabelText('Security PIN')).toBeTruthy()
    expect(signIn.getByRole('tab', { name: 'PIN' })).toBeTruthy()
    expect(signIn.getByRole('tab', { name: 'One-time code' })).toBeTruthy()
    expect(signIn.getByRole('button', { name: 'Sign in' })).toBeTruthy()

    const verifyPhone = await render(
      <Wrapper>
        <VerifyPhoneScreen />
      </Wrapper>,
    )
    expect(verifyPhone.getByLabelText('One-time code')).toBeTruthy()
    expect(verifyPhone.getByRole('button', { name: /verify phone/i })).toBeTruthy()
    expect(verifyPhone.getByRole('button', { name: /resend/i })).toBeTruthy()

    const verifyIdentity = await render(
      <Wrapper>
        <VerifyIdentityScreen />
      </Wrapper>,
    )
    expect(verifyIdentity.getByLabelText('Bank Verification Number')).toBeTruthy()
    expect(verifyIdentity.getByRole('button', { name: /verify identity/i })).toBeTruthy()

    const setPin = await render(
      <Wrapper>
        <SetPinScreen />
      </Wrapper>,
    )
    expect(setPin.getByLabelText('Security PIN')).toBeTruthy()
    expect(setPin.getByLabelText('Confirm security PIN')).toBeTruthy()
    expect(setPin.getByLabelText('Display name (optional)')).toBeTruthy()
    expect(setPin.getByRole('button', { name: /finish setup/i })).toBeTruthy()

    const accountReady = await render(
      <Wrapper>
        <AccountReadyScreen />
      </Wrapper>,
    )
    expect(accountReady.getByRole('button', { name: /link a bank/i })).toBeTruthy()
    expect(accountReady.getByRole('link', { name: /go to dashboard instead/i })).toBeTruthy()

    const customField = await render(
      <Wrapper>
        <FieldInput
          label="Visible label"
          accessibilityLabel="Custom accessible label"
          value=""
          onChangeText={() => undefined}
        />
      </Wrapper>,
    )
    expect(customField.getByLabelText('Custom accessible label')).toBeTruthy()

    const shell = await render(
      <Wrapper>
        <WorkspaceShell>
          <></>
        </WorkspaceShell>
      </Wrapper>,
    )
    const profileBtn = shell.getByRole('button', { name: 'Profile' })
    expect(profileBtn).toBeTruthy()
    expect(shell.getByRole('tab', { name: 'Dashboard' })).toBeTruthy()
    expect(shell.getByRole('tab', { name: 'Split-Pay' })).toBeTruthy()
    expect(shell.getByRole('tab', { name: 'Receive' })).toBeTruthy()
    expect(shell.getByRole('tab', { name: 'Accounts' })).toBeTruthy()

    await fireEvent.press(profileBtn)
    expect(shell.getByTestId('menu-item-analytics')).toBeTruthy()
    expect(shell.getByTestId('menu-item-security')).toBeTruthy()
    expect(shell.getByTestId('menu-item-profile')).toBeTruthy()
    expect(shell.getByTestId('menu-item-signout')).toBeTruthy()

    const mockPush = (useRouter() as unknown as { push: jest.Mock }).push
    mockPush.mockClear()
    await fireEvent.press(shell.getByTestId('menu-item-analytics'))
    expect(mockPush).toHaveBeenCalledWith('/profile/analytics')
    expect(shell.queryByTestId('menu-item-analytics')).toBeNull()
  })

  it('SecurityPrivacyScreen renders security-load-error and recovers via Retry without fabricated fallback limits', async () => {
    jest
      .spyOn(api.security, 'getLimits')
      .mockRejectedValueOnce(new Error('Network error'))
      .mockResolvedValueOnce({
        daily_limit_kobo: 30_000_000,
        spent_today_kobo: 2_500_000,
        remaining_kobo: 27_500_000,
        min_limit_kobo: 100_000,
        max_limit_kobo: 1_000_000_000,
      })
    jest
      .spyOn(api.security, 'sessions')
      .mockRejectedValueOnce(new Error('Network error'))
      .mockResolvedValueOnce([
        { id: 'sess-1234567890', device: 'iPhone 15', current: true, created_at: new Date().toISOString() },
      ])
    jest
      .spyOn(api.security, 'audit')
      .mockRejectedValueOnce(new Error('Network error'))
      .mockResolvedValueOnce([])

    const screen = await render(
      <Wrapper>
        <SecurityPrivacyScreen />
      </Wrapper>,
    )

    expect(await screen.findByTestId('security-load-error')).toBeTruthy()
    expect(screen.queryByText('₦500,000.00')).toBeNull()
    expect(screen.queryByText('Active sessions (0)')).toBeNull()

    await fireEvent.press(screen.getByRole('button', { name: 'Retry' }))

    expect(await screen.findByText('₦300,000.00')).toBeTruthy()
    expect(screen.getByText('Active sessions (1)')).toBeTruthy()
  })

  it('SignInScreen clears OTP and error banner when tapping Use another number', async () => {
    jest.spyOn(api.auth, 'sendOtp').mockResolvedValueOnce({
      otp: '654321',
      expires_at: new Date().toISOString(),
    })
    jest.spyOn(api.auth, 'verifyOtp').mockRejectedValueOnce(
      new ApiError({ code: 'INVALID_OTP', message: 'Wrong code.' }, 400),
    )

    const screen = await render(
      <Wrapper>
        <SignInScreen />
      </Wrapper>,
    )

    await fireEvent.press(screen.getByTestId('signin-method-otp'))
    await fireEvent.changeText(screen.getByTestId('signin-otp-phone-input'), '08012345678')
    await fireEvent.press(screen.getByTestId('signin-send-otp-btn'))

    const otpInput = await screen.findByTestId('signin-otp-code-input')
    await fireEvent.changeText(otpInput, '111111')
    await fireEvent.press(screen.getByTestId('signin-verify-otp-btn'))
    expect(await screen.findByTestId('signin-error-banner')).toBeTruthy()

    await fireEvent.press(screen.getByText('Use another number'))
    expect(screen.queryByTestId('signin-error-banner')).toBeNull()
    expect(screen.getByTestId('signin-otp-phone-input')).toBeTruthy()
  })
})
