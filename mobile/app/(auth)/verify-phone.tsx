import { useEffect, useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import { toApiError, type ApiError } from '@apapo/shared'
import { api } from '../../src/api/client.ts'
import { AuthShell } from '../../src/components/AuthShell.tsx'
import { AlertBanner, AppButton, FieldInput } from '../../src/components/ui.tsx'
import { useAuth } from '../../src/context/AuthContext.tsx'
import { useFlow } from '../../src/context/FlowContext.tsx'
import { useTheme } from '../../src/context/ThemeContext.tsx'
import { useToast } from '../../src/context/ToastContext.tsx'
import { maskPhoneDisplay } from '../../src/lib/phone.ts'
import { FONTS } from '../../src/theme/tokens.ts'

type OtpErrorKind = 'incorrect' | 'expired' | 'rate_limit' | null

function classifyOtpError(err: ApiError): OtpErrorKind {
  const code = err.code.toUpperCase()
  const msg = err.message.toLowerCase()
  if (err.status === 429 || code.includes('RATE') || code.includes('LIMIT') || msg.includes('too many') || msg.includes('limit')) {
    return 'rate_limit'
  }
  if (code.includes('EXPIRED') || msg.includes('expired')) return 'expired'
  return 'incorrect'
}

export default function VerifyPhoneScreen() {
  const router = useRouter()
  const { tokens } = useTheme()
  const toast = useToast()
  const { setSessionToken } = useAuth()
  const { onboarding } = useFlow()
  const [otp, setOtp] = useState('')
  const [loading, setLoading] = useState(false)
  const [cooldown, setCooldown] = useState(30)
  const [errorKind, setErrorKind] = useState<OtpErrorKind>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  useEffect(() => {
    if (cooldown <= 0) return
    const t = setTimeout(() => setCooldown((c) => Math.max(0, c - 1)), 1000)
    return () => clearTimeout(t)
  }, [cooldown])

  async function handleVerify() {
    if (!otp.trim()) {
      setErrorKind('incorrect')
      setErrorMsg('Enter the 6-digit verification code.')
      return
    }
    setLoading(true)
    setErrorKind(null)
    setErrorMsg(null)
    try {
      const res = await api.auth.verifyOtp(onboarding.phone, otp.trim())
      setSessionToken(res.token)
      toast.show('Phone verified successfully.', 'success')
      router.push('/(auth)/verify-identity')
    } catch (e) {
      const err = toApiError(e)
      setErrorKind(classifyOtpError(err))
      setErrorMsg(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleResend() {
    if (cooldown > 0 || loading) return
    setLoading(true)
    setErrorKind(null)
    setErrorMsg(null)
    try {
      const res = await api.auth.sendOtp(onboarding.phone)
      setCooldown(30)
      toast.show(res.otp ? `New code sent (${res.otp}).` : 'A new verification code was sent.', 'success')
    } catch (e) {
      const err = toApiError(e)
      setErrorKind(classifyOtpError(err))
      setErrorMsg(err.message)
    } finally {
      setLoading(false)
    }
  }

  const errorTitle =
    errorKind === 'expired'
      ? 'Code expired'
      : errorKind === 'rate_limit'
        ? 'Resend temporarily unavailable'
        : "That code doesn’t match"

  return (
    <AuthShell
      backLabel="←  Change phone number"
      onBack={() => router.back()}
      progressStep="phone"
    >
      <View style={{ gap: 7 }}>
        <Text
          style={{
            fontFamily: FONTS.semibold,
            fontSize: 32,
            lineHeight: 39,
            letterSpacing: -1.15,
            color: tokens.ink,
          }}
        >
          Check your phone
        </Text>
        <Text style={{ fontFamily: FONTS.regular, fontSize: 16, lineHeight: 23, color: tokens.inkMuted }}>
          Enter the one-time code sent to {maskPhoneDisplay(onboarding.phone)}.
        </Text>
      </View>

      <FieldInput
        testID="otp-input"
        label="One-time code"
        value={otp}
        onChangeText={(v) => {
          setOtp(v.replace(/\D/g, '').slice(0, 6))
          setErrorKind(null)
          setErrorMsg(null)
        }}
        placeholder="Enter the code"
        keyboardType="number-pad"
        maxLength={6}
        mono
        error={Boolean(errorKind)}
      />

      {errorKind && errorMsg ? (
        <AlertBanner
          testID="otp-error-banner"
          title={errorTitle}
          body={errorMsg}
          actionLabel={errorKind === 'expired' ? 'Send a new code' : undefined}
          onAction={errorKind === 'expired' ? handleResend : undefined}
        />
      ) : null}

      <Text style={{ fontFamily: FONTS.regular, fontSize: 13, lineHeight: 18, color: tokens.inkMuted }}>
        The code expires 5 minutes after it’s sent.
      </Text>

      <AppButton
        testID="verify-otp-btn"
        label="Verify phone"
        disabled={otp.trim().length < 4}
        loading={loading}
        onPress={handleVerify}
      />

      <Pressable
        testID="resend-otp-btn"
        accessibilityRole="button"
        accessibilityState={{ disabled: cooldown > 0 || loading }}
        onPress={handleResend}
        disabled={cooldown > 0 || loading}
        hitSlop={8}
      >
        <Text style={{ fontFamily: FONTS.semibold, fontSize: 14, lineHeight: 20, color: tokens.teal }}>
          {cooldown > 0 ? `Resend available in ${cooldown}s` : 'Didn’t get a code? Resend code'}
        </Text>
      </Pressable>
    </AuthShell>
  )
}
