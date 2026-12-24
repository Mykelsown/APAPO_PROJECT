import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../api/client'
import { toApiError } from '../api/errors'
import { ApapoLogo } from '../components/ApapoLogo'
import { Button, cx, useToast } from '../components/ui'
import { useAuth } from '../context/useAuth'
import { useTheme } from '../context/useTheme'

type FlowMode = 'signup' | 'signin'
type SigninMethod = 'pin' | 'otp'
type SignupStep = 'phone' | 'otp' | 'bvn' | 'pin' | 'ready'
type OtpErrorKind = 'incorrect' | 'expired' | 'rate_limit' | null

function normalizePhone(raw: string): string {
  const digits = raw.replace(/\s+/g, '')
  if (!digits) return ''
  if (digits.startsWith('+') || digits.startsWith('0')) return digits
  if (/^\d{10}$/.test(digits)) return `+234${digits}`
  return digits
}

function maskPhoneDisplay(raw: string): string {
  const d = raw.replace(/\D/g, '')
  const tail = d.slice(-4) || '••••'
  return `+234 ••• ••• ${tail}`
}

function formatLockedUntil(details: unknown): string | null {
  if (!details || typeof details !== 'object') return null
  const lockedUntil = (details as { locked_until?: unknown }).locked_until
  if (typeof lockedUntil !== 'string') return null
  const dt = new Date(lockedUntil)
  if (Number.isNaN(dt.getTime())) return null
  return dt.toLocaleTimeString('en-NG', { hour: '2-digit', minute: '2-digit' })
}

export function Onboarding({ initialMode }: { initialMode?: FlowMode } = {}) {
  const nav = useNavigate()
  const toast = useToast()
  const { login, completeOnboarding } = useAuth()
  const { isDark, toggleTheme } = useTheme()

  const [mode, setMode] = useState<FlowMode>(() => {
    if (initialMode) return initialMode
    if (typeof window !== 'undefined' && (window.location.pathname.includes('login') || window.location.pathname.includes('signin'))) {
      return 'signin'
    }
    return 'signup'
  })

  // Signup state
  const [step, setStep] = useState<SignupStep>('phone')
  const [phone, setPhone] = useState('')
  const [otp, setOtp] = useState('')
  const [bvn, setBvn] = useState('')
  const [pin, setPin] = useState('')
  const [confirmPin, setConfirmPin] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [otpErrorKind, setOtpErrorKind] = useState<OtpErrorKind>(null)
  const [otpErrorMsg, setOtpErrorMsg] = useState<string | null>(null)
  const [bvnError, setBvnError] = useState<string | null>(null)
  const [pinMismatch, setPinMismatch] = useState(false)
  const [pinError, setPinError] = useState<string | null>(null)

  // Sign-in state
  const [signinMethod, setSigninMethod] = useState<SigninMethod>('pin')
  const [signinStep, setSigninStep] = useState<'phone' | 'otp'>('phone')
  const [loginPhone, setLoginPhone] = useState('')
  const [loginPin, setLoginPin] = useState('')
  const [loginOtp, setLoginOtp] = useState('')
  const [signinBanner, setSigninBanner] = useState<{ title: string; body: string } | null>(null)

  const [loading, setLoading] = useState(false)
  const [resendCooldown, setResendCooldown] = useState(0)
  const [helpOpen, setHelpOpen] = useState(false)
  const [legalModal, setLegalModal] = useState<'privacy' | 'terms' | null>(null)

  useEffect(() => {
    if (resendCooldown <= 0) return
    const id = setTimeout(() => setResendCooldown((c) => Math.max(0, c - 1)), 1000)
    return () => clearTimeout(id)
  }, [resendCooldown])

  function classifyOtpError(err: ReturnType<typeof toApiError>): OtpErrorKind {
    const code = err.code.toUpperCase()
    const msg = err.message.toLowerCase()
    if (err.status === 429 || code.includes('RATE') || code.includes('LIMIT') || msg.includes('too many') || msg.includes('limit')) {
      return 'rate_limit'
    }
    if (code.includes('EXPIRED') || msg.includes('expired')) {
      return 'expired'
    }
    return 'incorrect'
  }

  async function handleSendSignupOtp() {
    const normalized = normalizePhone(phone)
    if (!normalized) {
      toast.show('Please enter your mobile number.', 'error')
      return
    }
    setLoading(true)
    setOtpErrorKind(null)
    setOtpErrorMsg(null)
    try {
      const res = await api.auth.sendOtp(normalized)
      if (res.otp) {
        toast.show(`Verification code sent (${res.otp}).`, 'success')
      } else {
        toast.show('Verification code sent to your mobile number.', 'success')
      }
      setStep('otp')
      setResendCooldown(30)
    } catch (e) {
      const err = toApiError(e)
      const kind = classifyOtpError(err)
      if (kind === 'rate_limit') {
        setOtpErrorKind('rate_limit')
        setOtpErrorMsg(err.message)
        setStep('otp')
      } else {
        toast.show(err.message, 'error')
      }
    } finally {
      setLoading(false)
    }
  }

  async function handleVerifySignupOtp() {
    const normalized = normalizePhone(phone)
    if (!otp.trim()) {
      setOtpErrorKind('incorrect')
      setOtpErrorMsg('Enter the 6-digit verification code.')
      return
    }
    setLoading(true)
    setOtpErrorKind(null)
    setOtpErrorMsg(null)
    try {
      const res = await api.auth.verifyOtp(normalized, otp.trim())
      completeOnboarding(res.token)
      toast.show('Phone verified successfully.', 'success')
      setStep('bvn')
    } catch (e) {
      const err = toApiError(e)
      setOtpErrorKind(classifyOtpError(err))
      setOtpErrorMsg(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleSubmitBvn() {
    if (bvn.length !== 11) {
      setBvnError('Enter your 11-digit Bank Verification Number.')
      return
    }
    setLoading(true)
    setBvnError(null)
    try {
      const res = await api.auth.submitBvn(bvn.trim())
      if (!res.verified) {
        setBvnError('Re-enter the 11-digit number from your bank.')
        return
      }
      toast.show(res.name ? `Identity verified: ${res.name}` : 'Identity verified.', 'success')
      setStep('pin')
    } catch (e) {
      setBvnError(toApiError(e).message)
    } finally {
      setLoading(false)
    }
  }

  async function handleSetPin() {
    setPinError(null)
    if (pin.length < 4 || pin.length > 6) {
      setPinError('PIN must be 4 to 6 digits.')
      return
    }
    if (pin !== confirmPin) {
      setPinMismatch(true)
      return
    }
    setPinMismatch(false)
    setLoading(true)
    try {
      await api.auth.setPin({
        pin,
        confirm_pin: confirmPin,
        ...(displayName.trim() ? { display_name: displayName.trim() } : {}),
      })
      toast.show('Security PIN configured.', 'success')
      setStep('ready')
    } catch (e) {
      setPinError(toApiError(e).message)
    } finally {
      setLoading(false)
    }
  }

  async function handlePinSignIn() {
    const normalized = normalizePhone(loginPhone)
    if (!normalized || loginPin.length < 4) {
      setSigninBanner({ title: 'Check your details', body: 'Enter your registered phone number and 4–6 digit security PIN.' })
      return
    }
    setLoading(true)
    setSigninBanner(null)
    try {
      await login(normalized, loginPin.trim())
      toast.show('Signed in successfully.', 'success')
      nav('/', { replace: true })
    } catch (e) {
      const err = toApiError(e)
      if (err.status === 423 || err.code === 'LOCKED' || err.code === 'ACCOUNT_LOCKED') {
        const until = formatLockedUntil(err.details)
        setSigninBanner({
          title: 'Account temporarily locked',
          body: until
            ? `Too many wrong PINs. Try again after ${until}.`
            : 'Too many wrong PINs. Try again later.',
        })
      } else {
        setSigninBanner({ title: 'Could not sign in', body: err.message })
      }
    } finally {
      setLoading(false)
    }
  }

  async function handleSendSigninOtp() {
    const normalized = normalizePhone(loginPhone)
    if (!normalized) {
      setSigninBanner({ title: 'Phone number required', body: 'Enter your Nigerian mobile number to receive a one-time code.' })
      return
    }
    setLoading(true)
    setSigninBanner(null)
    try {
      const res = await api.auth.sendOtp(normalized)
      toast.show(res.otp ? `Sign-in code sent (${res.otp}).` : 'Sign-in code sent.', 'success')
      setSigninStep('otp')
      setResendCooldown(30)
    } catch (e) {
      const err = toApiError(e)
      setSigninBanner({ title: err.status === 429 ? 'Too many code requests' : 'Could not send code', body: err.message })
    } finally {
      setLoading(false)
    }
  }

  async function handleVerifySigninOtp() {
    const normalized = normalizePhone(loginPhone)
    if (!loginOtp.trim()) {
      setSigninBanner({ title: 'Code required', body: 'Enter the one-time code sent to your mobile number.' })
      return
    }
    setLoading(true)
    setSigninBanner(null)
    try {
      const res = await api.auth.verifyOtp(normalized, loginOtp.trim())
      completeOnboarding(res.token)
      toast.show('Signed in successfully.', 'success')
      nav('/', { replace: true })
    } catch (e) {
      const err = toApiError(e)
      setSigninBanner({ title: 'That code doesn’t match', body: err.message })
    } finally {
      setLoading(false)
    }
  }

  function renderUtilityLeft() {
    if (mode === 'signin') {
      if (signinMethod === 'otp' && signinStep === 'otp') {
        return (
          <button
            type="button"
            onClick={() => {
              setSigninStep('phone')
              setSigninBanner(null)
            }}
            className="text-[13px] font-semibold text-[var(--color-teal)] hover:underline cursor-pointer"
          >
            ← Use another number
          </button>
        )
      }
      return (
        <Link to="/" className="text-[13px] font-semibold text-[var(--color-teal)] hover:underline">
          ← Back to Apapo
        </Link>
      )
    }

    if (step === 'otp') {
      return (
        <button
          type="button"
          onClick={() => {
            setStep('phone')
            setOtpErrorKind(null)
          }}
          className="text-[13px] font-semibold text-[var(--color-teal)] hover:underline cursor-pointer"
        >
          ← Change phone number
        </button>
      )
    }
    if (step === 'bvn') {
      return (
        <button
          type="button"
          onClick={() => {
            setStep('otp')
            setBvnError(null)
          }}
          className="text-[13px] font-semibold text-[var(--color-teal)] hover:underline cursor-pointer"
        >
          ← Back to phone verification
        </button>
      )
    }
    if (step === 'pin') {
      return (
        <button
          type="button"
          onClick={() => setStep('bvn')}
          className="text-[13px] font-semibold text-[var(--color-teal)] hover:underline cursor-pointer"
        >
          ← Back to identity verification
        </button>
      )
    }
    if (step === 'ready') {
      return <span className="text-[13px] font-semibold text-[var(--color-ink-muted)]">Account setup</span>
    }
    return (
      <Link to="/" className="text-[13px] font-semibold text-[var(--color-teal)] hover:underline">
        ← Back to Apapo
      </Link>
    )
  }

  return (
    <div className="min-h-dvh flex flex-col lg:flex-row bg-[var(--color-canvas)] text-[var(--color-ink)]">
      {/* Mobile Header */}
      <div className="flex items-center justify-between bg-[#042f2e] px-5 py-4 text-white lg:hidden">
        <ApapoLogo tone="dark" size="compact" subtitle="OPEN BANKING FOR NIGERIA" />
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          className="rounded-full border border-[#25554e] bg-[#0b3b38] px-3 py-1.5 text-xs font-semibold text-[#bdf1db]"
        >
          {isDark ? 'Light' : 'Dark'}
        </button>
      </div>

      {/* Left Brand Panel (548px on desktop) */}
      <aside className="relative hidden lg:flex lg:w-[548px] shrink-0 flex-col justify-between overflow-hidden bg-[#042f2e] px-[51px] pb-[40px] pt-[49px] text-white">
        {/* Decorative Mint Currents */}
        <svg
          aria-hidden="true"
          viewBox="0 0 548 900"
          fill="none"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-25 select-none"
        >
          <path d="M-40 240C140 180 280 280 590 170" stroke="#bdf1db" strokeWidth="42" strokeLinecap="round" />
          <path d="M-40 430C180 350 320 460 590 340" stroke="#0f766e" strokeWidth="64" strokeLinecap="round" />
          <path d="M-40 620C150 560 330 660 590 520" stroke="#bdf1db" strokeWidth="26" strokeLinecap="round" />
        </svg>

        <div className="relative z-10">
          <ApapoLogo tone="dark" size="auth" subtitle="OPEN BANKING FOR NIGERIA" />
        </div>

        <div className="relative z-10 space-y-5">
          <h1 className="text-[52px] font-bold leading-[55px] tracking-[-2.6px] text-white">
            All your banks.
            <br />
            One workspace.
          </h1>
          <p className="max-w-[400px] text-[17px] leading-[26px] text-[#b8d9ce]">
            Link your accounts, see your balances, and move money from one place.
          </p>
        </div>

        <div className="relative z-10 space-y-3 border-t border-[#3b6961] pt-5">
          <p className="text-[11px] font-bold uppercase tracking-[1.3px] text-[#bdf1db]">
            YOU CONTROL WHAT YOU SHARE
          </p>
          <p className="text-[15px] leading-[23px] text-[#b8d9ce]">
            You choose which banks to link and can revoke access at any time.
          </p>
        </div>
      </aside>

      {/* Right Auth Panel */}
      <main className="flex flex-1 flex-col justify-between bg-[var(--color-canvas)] px-5 pb-8 pt-6 sm:px-[58px] lg:pb-[34px] lg:pt-[42px]">
        {/* Top Utility Bar */}
        <div className="flex items-center justify-between">
          {renderUtilityLeft()}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="hidden lg:inline-flex items-center rounded-full border border-[var(--color-border-card)] bg-[var(--color-surface)] px-3 py-1 text-xs font-semibold text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] cursor-pointer"
            >
              {isDark ? 'Light mode' : 'Dark mode'}
            </button>
            <button
              type="button"
              onClick={() => setHelpOpen((h) => !h)}
              className="text-[13px] font-semibold text-[var(--color-teal)] hover:underline cursor-pointer"
            >
              Get help
            </button>
          </div>
        </div>

        {/* Help Notice */}
        {helpOpen && (
          <div className="mx-auto mt-4 w-full max-w-[496px] rounded-[14px] border border-[var(--color-border-card)] bg-[var(--color-mint-soft)] p-3.5 text-xs text-[var(--color-ink)]">
            <p className="font-bold">Need help signing in?</p>
            <p className="mt-1 text-[var(--color-ink-muted)]">
              Use your Nigerian mobile number (<span className="font-mono">+234</span> or <span className="font-mono">080...</span>). Codes expire after 5 minutes and can be requested up to 3 times per 10 minutes.
            </p>
          </div>
        )}

        {/* Center Auth Card */}
        <div className="mx-auto my-8 w-full max-w-[496px] rounded-[20px] border border-[var(--color-border-card)] bg-[var(--color-surface)] p-6 sm:p-[31px]">
          {mode === 'signin' ? (
            <div className="flex flex-col gap-[19px]">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex w-fit rounded-[20px] bg-[var(--color-mint-soft)] px-[11px] py-[6px] text-[10px] font-bold uppercase tracking-[1.15px] text-[var(--color-teal)]">
                  SIGN IN
                </span>
                <div className="inline-flex rounded-[9px] border border-[var(--color-border-card)] bg-[var(--color-surface-muted)] p-[3px] text-[11px] font-semibold">
                  <button
                    type="button"
                    onClick={() => {
                      setSigninMethod('pin')
                      setSigninBanner(null)
                    }}
                    className={cx(
                      'rounded-[6px] px-2.5 py-1 transition-colors cursor-pointer',
                      signinMethod === 'pin' ? 'bg-[#042f2e] text-white' : 'text-[var(--color-ink-muted)]',
                    )}
                  >
                    PIN
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSigninMethod('otp')
                      setSigninStep('phone')
                      setSigninBanner(null)
                    }}
                    className={cx(
                      'rounded-[6px] px-2.5 py-1 transition-colors cursor-pointer',
                      signinMethod === 'otp' ? 'bg-[#042f2e] text-white' : 'text-[var(--color-ink-muted)]',
                    )}
                  >
                    One-time code
                  </button>
                </div>
              </div>

              {signinMethod === 'pin' ? (
                <>
                  <div>
                    <h2 className="text-[32px] sm:text-[36px] font-bold leading-[40px] tracking-[-1.5px] text-[var(--color-ink)]">
                      Welcome back
                    </h2>
                    <p className="mt-1.5 text-[15px] leading-[22px] text-[var(--color-ink-muted)]">
                      Sign in with your Nigerian mobile number and security PIN.
                    </p>
                  </div>

                  {signinBanner && (
                    <div
                      role="alert"
                      className="rounded-[12px] border border-[var(--color-peach-border)] bg-[var(--color-peach-surface)] p-3.5 text-xs text-[var(--color-peach-ink)]"
                    >
                      <p className="font-bold">{signinBanner.title}</p>
                      <p className="mt-0.5">{signinBanner.body}</p>
                    </div>
                  )}

                  <div className="space-y-3.5">
                    <div>
                      <label htmlFor="signin-phone" className="block text-[13px] font-semibold text-[var(--color-ink)] mb-1.5">
                        Mobile number
                      </label>
                      <div className="flex items-center rounded-[10px] border border-[var(--color-border-input)] bg-[var(--color-surface)] px-[14px] py-[10px] focus-within:border-[var(--color-teal)]">
                        <span className="font-mono text-[15px] font-medium text-[var(--color-ink)]">+234</span>
                        <span className="mx-3 h-[19px] w-px bg-[var(--color-border-card)]" />
                        <input
                          id="signin-phone"
                          type="tel"
                          inputMode="tel"
                          value={loginPhone}
                          onChange={(e) => setLoginPhone(e.target.value)}
                          placeholder="801 234 5678"
                          className="w-full bg-transparent font-mono text-[15px] text-[var(--color-ink)] placeholder:text-[var(--color-ink-muted)]/60 focus:outline-hidden"
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="signin-pin" className="block text-[13px] font-semibold text-[var(--color-ink)] mb-1.5">
                        Security PIN
                      </label>
                      <input
                        id="signin-pin"
                        type="password"
                        inputMode="numeric"
                        maxLength={6}
                        value={loginPin}
                        onChange={(e) => setLoginPin(e.target.value.replace(/\D/g, ''))}
                        placeholder="Enter 4–6 digit PIN"
                        className="min-h-11 w-full rounded-[10px] border border-[var(--color-border-input)] bg-[var(--color-surface)] px-[14px] py-[10px] font-mono text-[15px] text-[var(--color-ink)] placeholder:text-[var(--color-ink-muted)]/60 focus:border-[var(--color-teal)] focus:outline-hidden"
                      />
                    </div>
                  </div>

                  <Button onClick={handlePinSignIn} loading={loading} disabled={!loginPhone.trim() || loginPin.length < 4} block>
                    Sign in
                  </Button>
                </>
              ) : signinStep === 'phone' ? (
                <>
                  <div>
                    <h2 className="text-[32px] sm:text-[36px] font-bold leading-[40px] tracking-[-1.5px] text-[var(--color-ink)]">
                      Welcome back
                    </h2>
                    <p className="mt-1.5 text-[15px] leading-[22px] text-[var(--color-ink-muted)]">
                      Enter your Nigerian mobile number to receive a one-time sign-in code.
                    </p>
                  </div>

                  {signinBanner && (
                    <div
                      role="alert"
                      className="rounded-[12px] border border-[var(--color-peach-border)] bg-[var(--color-peach-surface)] p-3.5 text-xs text-[var(--color-peach-ink)]"
                    >
                      <p className="font-bold">{signinBanner.title}</p>
                      <p className="mt-0.5">{signinBanner.body}</p>
                    </div>
                  )}

                  <div>
                    <label htmlFor="signin-otp-phone" className="block text-[13px] font-semibold text-[var(--color-ink)] mb-1.5">
                      Mobile number
                    </label>
                    <div className="flex items-center rounded-[10px] border border-[var(--color-border-input)] bg-[var(--color-surface)] px-[14px] py-[10px] focus-within:border-[var(--color-teal)]">
                      <span className="font-mono text-[15px] font-medium text-[var(--color-ink)]">+234</span>
                      <span className="mx-3 h-[19px] w-px bg-[var(--color-border-card)]" />
                      <input
                        id="signin-otp-phone"
                        type="tel"
                        inputMode="tel"
                        value={loginPhone}
                        onChange={(e) => setLoginPhone(e.target.value)}
                        placeholder="801 234 5678"
                        className="w-full bg-transparent font-mono text-[15px] text-[var(--color-ink)] placeholder:text-[var(--color-ink-muted)]/60 focus:outline-hidden"
                      />
                    </div>
                  </div>

                  <Button onClick={handleSendSigninOtp} loading={loading} disabled={!loginPhone.trim()} block>
                    Send sign-in code
                  </Button>
                </>
              ) : (
                <>
                  <div>
                    <h2 className="text-[32px] sm:text-[36px] font-bold leading-[40px] tracking-[-1.5px] text-[var(--color-ink)]">
                      Enter your sign-in code
                    </h2>
                    <p className="mt-1.5 text-[15px] leading-[22px] text-[var(--color-ink-muted)]">
                      Enter the one-time code sent to <span className="font-mono">{maskPhoneDisplay(loginPhone)}</span> to sign in.
                    </p>
                  </div>

                  {signinBanner && (
                    <div
                      role="alert"
                      className="rounded-[12px] border border-[var(--color-peach-border)] bg-[var(--color-peach-surface)] p-3.5 text-xs text-[var(--color-peach-ink)]"
                    >
                      <p className="font-bold">{signinBanner.title}</p>
                      <p className="mt-0.5">{signinBanner.body}</p>
                    </div>
                  )}

                  <div>
                    <label htmlFor="signin-otp-code" className="block text-[13px] font-semibold text-[var(--color-ink)] mb-1.5">
                      One-time code
                    </label>
                    <input
                      id="signin-otp-code"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={loginOtp}
                      onChange={(e) => setLoginOtp(e.target.value.replace(/\D/g, ''))}
                      placeholder="Enter 6-digit code"
                      className="min-h-11 w-full rounded-[10px] border border-[var(--color-teal)] bg-[var(--color-surface)] px-[14px] py-[10px] font-mono text-[15px] tracking-widest text-[var(--color-ink)] placeholder:tracking-normal placeholder:text-[var(--color-ink-muted)]/60 focus:outline-hidden"
                    />
                    <p className="mt-1.5 text-xs text-[var(--color-ink-muted)]">The code expires 5 minutes after it’s sent.</p>
                  </div>

                  <Button onClick={handleVerifySigninOtp} loading={loading} disabled={loginOtp.length < 4} block>
                    Sign in
                  </Button>

                  <div className="flex items-center justify-between text-xs font-semibold text-[var(--color-teal)]">
                    <button
                      type="button"
                      disabled={resendCooldown > 0}
                      onClick={handleSendSigninOtp}
                      className="hover:underline disabled:text-[var(--color-ink-muted)] cursor-pointer disabled:cursor-not-allowed"
                    >
                      {resendCooldown > 0 ? `Resend code (${resendCooldown}s)` : 'Resend code'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSigninStep('phone')}
                      className="hover:underline cursor-pointer"
                    >
                      Use another number
                    </button>
                  </div>
                </>
              )}

              <div className="border-t border-[var(--color-border-card)] pt-4 text-center text-[13px] text-[var(--color-ink-muted)]">
                New to Apapo?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('signup')
                    setStep('phone')
                    setSigninBanner(null)
                  }}
                  className="font-semibold text-[var(--color-teal)] hover:underline cursor-pointer"
                >
                  Create an account
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-[19px]">
              {/* STEP 01: PHONE */}
              {step === 'phone' && (
                <>
                  <span className="inline-flex w-fit rounded-[20px] bg-[var(--color-mint-soft)] px-[11px] py-[6px] text-[10px] font-bold uppercase tracking-[1.15px] text-[var(--color-teal)]">
                    01 / PHONE
                  </span>
                  <div>
                    <h2 className="text-[32px] sm:text-[36px] font-bold leading-[40px] tracking-[-1.5px] text-[var(--color-ink)]">
                      Create your Apapo account
                    </h2>
                    <p className="mt-1.5 text-[15px] leading-[22px] text-[var(--color-ink-muted)]">
                      Start with the Nigerian mobile number you want to use with Apapo.
                    </p>
                  </div>

                  <div>
                    <label htmlFor="signup-phone" className="block text-[13px] font-semibold text-[var(--color-ink)] mb-1.5">
                      Mobile number
                    </label>
                    <div className="flex items-center rounded-[10px] border border-[var(--color-border-input)] bg-[var(--color-surface)] px-[14px] py-[10px] focus-within:border-[var(--color-teal)]">
                      <span className="font-mono text-[15px] font-medium text-[var(--color-ink)]">+234</span>
                      <span className="mx-3 h-[19px] w-px bg-[var(--color-border-card)]" />
                      <input
                        id="signup-phone"
                        type="tel"
                        inputMode="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="801 234 5678"
                        className="w-full bg-transparent font-mono text-[15px] text-[var(--color-ink)] placeholder:text-[var(--color-ink-muted)]/60 focus:outline-hidden"
                      />
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-[var(--color-ink-muted)]">
                      By continuing, you agree to the Terms of use and acknowledge the Privacy notice.
                    </p>
                  </div>

                  <Button onClick={handleSendSignupOtp} loading={loading} disabled={!phone.trim()} block>
                    Send verification code
                  </Button>

                  <div className="border-t border-[var(--color-border-card)] pt-4 text-center text-[13px] text-[var(--color-ink-muted)]">
                    Already have an account?{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setMode('signin')
                        setSigninBanner(null)
                      }}
                      className="font-semibold text-[var(--color-teal)] hover:underline cursor-pointer"
                    >
                      Sign in
                    </button>
                  </div>
                </>
              )}

              {/* STEP 01: OTP VERIFICATION + 3 FIGMA ERROR STATES */}
              {step === 'otp' && (
                <>
                  <span className="inline-flex w-fit rounded-[20px] bg-[var(--color-mint-soft)] px-[11px] py-[6px] text-[10px] font-bold uppercase tracking-[1.15px] text-[var(--color-teal)]">
                    01 / PHONE
                  </span>
                  <div>
                    <h2 className="text-[32px] sm:text-[36px] font-bold leading-[40px] tracking-[-1.5px] text-[var(--color-ink)]">
                      {otpErrorKind === 'expired'
                        ? 'Your code has expired'
                        : otpErrorKind === 'rate_limit'
                          ? 'Too many code requests'
                          : 'Check your phone'}
                    </h2>
                    <p className="mt-1.5 text-[15px] leading-[22px] text-[var(--color-ink-muted)]">
                      {otpErrorKind === 'expired'
                        ? 'Codes are valid for 5 minutes. Request a fresh code to continue.'
                        : otpErrorKind === 'rate_limit'
                          ? 'You’ve reached the limit of 3 code requests in 10 minutes.'
                          : `Enter the one-time code sent to ${maskPhoneDisplay(phone)}.`}
                    </p>
                  </div>

                  {otpErrorKind === 'incorrect' && (
                    <div role="alert" className="rounded-[12px] border border-[var(--color-peach-border)] bg-[var(--color-peach-surface)] p-3.5 text-xs text-[var(--color-peach-ink)]">
                      <p className="font-bold">That code doesn’t match</p>
                      <p className="mt-0.5">{otpErrorMsg || 'Check the latest SMS or request a new code.'}</p>
                    </div>
                  )}

                  {otpErrorKind === 'expired' && (
                    <div role="alert" className="rounded-[12px] border border-[var(--color-peach-border)] bg-[var(--color-peach-surface)] p-3.5 text-xs text-[var(--color-peach-ink)]">
                      <p className="font-bold">Code expired</p>
                      <p className="mt-0.5">A new code replaces the previous one.</p>
                    </div>
                  )}

                  {otpErrorKind === 'rate_limit' && (
                    <div role="alert" className="rounded-[12px] border border-[var(--color-peach-border)] bg-[var(--color-peach-surface)] p-3.5 text-xs text-[var(--color-peach-ink)]">
                      <p className="font-bold">Resend temporarily unavailable</p>
                      <p className="mt-0.5">Wait for the request window to reset. You can still use a valid code.</p>
                    </div>
                  )}

                  <div>
                    <label htmlFor="signup-otp" className="block text-[13px] font-semibold text-[var(--color-ink)] mb-1.5">
                      One-time code
                    </label>
                    <input
                      id="signup-otp"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={otp}
                      onChange={(e) => {
                        setOtp(e.target.value.replace(/\D/g, ''))
                        if (otpErrorKind === 'incorrect') setOtpErrorKind(null)
                      }}
                      placeholder="Enter 6-digit code"
                      className={cx(
                        'min-h-11 w-full rounded-[10px] border px-[14px] py-[10px] font-mono text-[15px] tracking-widest text-[var(--color-ink)] placeholder:tracking-normal placeholder:text-[var(--color-ink-muted)]/60 focus:outline-hidden',
                        otpErrorKind === 'incorrect'
                          ? 'border-[#bd6655] bg-[var(--color-surface)]'
                          : otpErrorKind === 'expired'
                            ? 'border-[var(--color-border-input)] bg-[var(--color-surface-muted)]'
                            : 'border-[var(--color-border-input)] bg-[var(--color-surface)] focus:border-[var(--color-teal)]',
                      )}
                    />
                    <p className="mt-1.5 text-xs text-[var(--color-ink-muted)]">
                      {otpErrorKind === 'incorrect'
                        ? 'You can request up to 3 codes in 10 minutes.'
                        : otpErrorKind === 'rate_limit'
                          ? 'Only the latest code can be used. It expires after 5 minutes.'
                          : 'The code expires 5 minutes after it’s sent.'}
                    </p>
                  </div>

                  {otpErrorKind === 'expired' ? (
                    <Button onClick={handleSendSignupOtp} loading={loading} block>
                      Send a new code
                    </Button>
                  ) : (
                    <Button
                      onClick={handleVerifySignupOtp}
                      loading={loading}
                      disabled={!otp.trim()}
                      block
                    >
                      {otpErrorKind === 'incorrect' ? 'Try again' : otpErrorKind === 'rate_limit' ? 'Verify code' : 'Verify phone'}
                    </Button>
                  )}

                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-[var(--color-ink-muted)]">Didn’t get a code?</span>
                    {otpErrorKind === 'rate_limit' ? (
                      <span className="text-[var(--color-ink-muted)]">Resend unavailable</span>
                    ) : (
                      <button
                        type="button"
                        disabled={resendCooldown > 0}
                        onClick={handleSendSignupOtp}
                        className="text-[var(--color-teal)] hover:underline disabled:text-[var(--color-ink-muted)] cursor-pointer disabled:cursor-not-allowed"
                      >
                        {resendCooldown > 0 ? `Resend code (${resendCooldown}s)` : 'Resend code'}
                      </button>
                    )}
                  </div>
                </>
              )}

              {/* STEP 02: IDENTITY (BVN) */}
              {step === 'bvn' && (
                <>
                  <span className="inline-flex w-fit rounded-[20px] bg-[var(--color-mint-soft)] px-[11px] py-[6px] text-[10px] font-bold uppercase tracking-[1.15px] text-[var(--color-teal)]">
                    02 / IDENTITY
                  </span>
                  <div>
                    <h2 className="text-[32px] sm:text-[36px] font-bold leading-[40px] tracking-[-1.5px] text-[var(--color-ink)]">
                      {bvnError ? 'We couldn’t verify your identity' : 'Verify your identity'}
                    </h2>
                    <p className="mt-1.5 text-[15px] leading-[22px] text-[var(--color-ink-muted)]">
                      {bvnError
                        ? 'Check your BVN and try again. If it still doesn’t work, contact support.'
                        : 'Enter your 11-digit Bank Verification Number (BVN) to verify your identity.'}
                    </p>
                  </div>

                  {bvnError && (
                    <div role="alert" className="rounded-[12px] border border-[var(--color-peach-border)] bg-[var(--color-peach-surface)] p-3.5 text-xs text-[var(--color-peach-ink)]">
                      <p className="font-bold">BVN could not be verified</p>
                      <p className="mt-0.5">{bvnError}</p>
                    </div>
                  )}

                  <div>
                    <label htmlFor="signup-bvn" className="block text-[13px] font-semibold text-[var(--color-ink)] mb-1.5">
                      Bank Verification Number
                    </label>
                    <input
                      id="signup-bvn"
                      type="text"
                      inputMode="numeric"
                      maxLength={11}
                      value={bvn}
                      onChange={(e) => {
                        setBvn(e.target.value.replace(/\D/g, ''))
                        setBvnError(null)
                      }}
                      placeholder="Enter 11 digits"
                      className={cx(
                        'min-h-11 w-full rounded-[10px] border bg-[var(--color-surface)] px-[14px] py-[10px] font-mono text-[15px] text-[var(--color-ink)] placeholder:text-[var(--color-ink-muted)]/60 focus:outline-hidden',
                        bvnError ? 'border-[#bd6655]' : 'border-[var(--color-border-input)] focus:border-[var(--color-teal)]',
                      )}
                    />
                  </div>

                  <div className="rounded-[12px] border border-[var(--color-map-inset-border)] bg-[var(--color-map-inset-bg)] p-3.5 text-xs text-[var(--color-ink)]">
                    <p className="font-bold">Your BVN stays private</p>
                    <p className="mt-0.5 text-[var(--color-ink-muted)]">
                      It is used for identity verification and is never displayed back to you.
                    </p>
                  </div>

                  <Button onClick={handleSubmitBvn} loading={loading} disabled={bvn.length !== 11} block>
                    {bvnError ? 'Try verification again' : 'Verify identity'}
                  </Button>
                </>
              )}

              {/* STEP 03: SECURITY PIN + OPTIONAL DISPLAY NAME */}
              {step === 'pin' && (
                <>
                  <span className="inline-flex w-fit rounded-[20px] bg-[var(--color-mint-soft)] px-[11px] py-[6px] text-[10px] font-bold uppercase tracking-[1.15px] text-[var(--color-teal)]">
                    03 / SECURITY
                  </span>
                  <div>
                    <h2 className="text-[32px] sm:text-[36px] font-bold leading-[40px] tracking-[-1.5px] text-[var(--color-ink)]">
                      Set your security PIN
                    </h2>
                    <p className="mt-1.5 text-[15px] leading-[22px] text-[var(--color-ink-muted)]">
                      {pinMismatch
                        ? 'Both entries must match before you can finish setup.'
                        : 'Choose a 4–6 digit PIN to authorize payments and sensitive account changes.'}
                    </p>
                  </div>

                  {pinError && (
                    <div role="alert" className="rounded-[12px] border border-[var(--color-peach-border)] bg-[var(--color-peach-surface)] p-3.5 text-xs text-[var(--color-peach-ink)]">
                      {pinError}
                    </div>
                  )}

                  <div className="space-y-3.5">
                    <div>
                      <label htmlFor="signup-pin" className="block text-[13px] font-semibold text-[var(--color-ink)] mb-1.5">
                        Security PIN
                      </label>
                      <input
                        id="signup-pin"
                        type="password"
                        inputMode="numeric"
                        maxLength={6}
                        value={pin}
                        onChange={(e) => {
                          setPin(e.target.value.replace(/\D/g, ''))
                          setPinMismatch(false)
                        }}
                        placeholder="Enter 4–6 digits"
                        className="min-h-11 w-full rounded-[10px] border border-[var(--color-border-input)] bg-[var(--color-surface)] px-[14px] py-[10px] font-mono text-[15px] text-[var(--color-ink)] placeholder:text-[var(--color-ink-muted)]/60 focus:border-[var(--color-teal)] focus:outline-hidden"
                      />
                    </div>

                    <div>
                      <label htmlFor="signup-confirm-pin" className="block text-[13px] font-semibold text-[var(--color-ink)] mb-1.5">
                        Confirm security PIN
                      </label>
                      <input
                        id="signup-confirm-pin"
                        type="password"
                        inputMode="numeric"
                        maxLength={6}
                        value={confirmPin}
                        onChange={(e) => {
                          setConfirmPin(e.target.value.replace(/\D/g, ''))
                          setPinMismatch(false)
                        }}
                        placeholder="Re-enter your PIN"
                        className={cx(
                          'min-h-11 w-full rounded-[10px] border bg-[var(--color-surface)] px-[14px] py-[10px] font-mono text-[15px] text-[var(--color-ink)] placeholder:text-[var(--color-ink-muted)]/60 focus:outline-hidden',
                          pinMismatch ? 'border-[#ba594a]' : 'border-[var(--color-border-input)] focus:border-[var(--color-teal)]',
                        )}
                      />
                      {pinMismatch && (
                        <p role="alert" className="mt-1.5 font-mono text-xs font-medium text-[#853b2e] dark:text-[#f6cbbd]">
                          PINs don’t match. Check both entries and try again.
                        </p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="signup-display-name" className="block text-[13px] font-semibold text-[var(--color-ink)] mb-1.5">
                        Display name (optional)
                      </label>
                      <input
                        id="signup-display-name"
                        type="text"
                        maxLength={60}
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        placeholder="Enter a display name"
                        className="min-h-11 w-full rounded-[10px] border border-[var(--color-border-input)] bg-[var(--color-surface)] px-[14px] py-[10px] text-sm text-[var(--color-ink)] placeholder:text-[var(--color-ink-muted)]/60 focus:border-[var(--color-teal)] focus:outline-hidden"
                      />
                    </div>
                  </div>

                  <Button onClick={handleSetPin} loading={loading} disabled={pin.length < 4 || confirmPin.length < 4} block>
                    Finish setup
                  </Button>
                </>
              )}

              {/* SETUP COMPLETE */}
              {step === 'ready' && (
                <>
                  <span className="inline-flex w-fit rounded-[20px] bg-[#d7f3e4] dark:bg-[#144b45] px-[11px] py-[6px] text-[10px] font-bold uppercase tracking-[1.15px] text-[#225c52] dark:text-[#bdf1db]">
                    SETUP COMPLETE
                  </span>
                  <div>
                    <h2 className="text-[32px] sm:text-[36px] font-bold leading-[40px] tracking-[-1.5px] text-[var(--color-ink)]">
                      Your account is ready
                    </h2>
                    <p className="mt-1.5 text-[15px] leading-[22px] text-[var(--color-ink-muted)]">
                      You’ve verified your identity and set your security PIN. Link a bank to see your first balance in Apapo.
                    </p>
                  </div>

                  <div className="rounded-[12px] border border-[var(--color-map-inset-border)] bg-[var(--color-map-inset-bg)] p-3.5 text-xs font-semibold text-[var(--color-ink)]">
                    Identity verified · PIN set
                  </div>

                  <Button onClick={() => nav('/banks?link=1', { replace: true })} block>
                    Link a bank
                  </Button>
                  <button
                    type="button"
                    onClick={() => nav('/', { replace: true })}
                    className="text-center text-xs font-semibold text-[var(--color-teal)] hover:underline cursor-pointer"
                  >
                    Go to dashboard instead
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        {/* Bottom Footer */}
        <footer className="flex items-center justify-between text-xs">
          <span className="font-bold text-[var(--color-ink-muted)]">Apapo</span>
          <div className="flex items-center gap-[18px] font-semibold text-[var(--color-teal)]">
            <button type="button" onClick={() => setLegalModal('privacy')} className="hover:underline cursor-pointer">
              Privacy notice
            </button>
            <button type="button" onClick={() => setLegalModal('terms')} className="hover:underline cursor-pointer">
              Terms of use
            </button>
          </div>
        </footer>
      </main>

      {legalModal && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-md space-y-3 rounded-[20px] border border-[var(--color-border-card)] bg-[var(--color-surface)] p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[var(--color-ink)]">
                {legalModal === 'privacy' ? 'Privacy notice' : 'Terms of use'}
              </h3>
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                className="text-xs font-semibold text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] cursor-pointer"
              >
                Close
              </button>
            </div>
            <p className="text-xs leading-relaxed text-[var(--color-ink-muted)]">
              {legalModal === 'privacy'
                ? 'Apapo uses CBN-compliant Open Banking tokenized consent. Your BVN is hashed for identity verification and never displayed back to you, and banking passwords or card PINs are never stored.'
                : 'By creating an Apapo account, you authorize Open Banking consent grants you explicitly approve and can revoke any linked bank account at any time from Linked Accounts.'}
            </p>
            <Button onClick={() => setLegalModal(null)} block>
              Done
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
