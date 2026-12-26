import { useEffect, useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import { toApiError } from '@apapo/shared'
import { api } from '../../src/api/client.ts'
import { AuthShell } from '../../src/components/AuthShell.tsx'
import { AlertBanner, AppButton, FieldInput } from '../../src/components/ui.tsx'
import { useAuth } from '../../src/context/AuthContext.tsx'
import { useTheme } from '../../src/context/ThemeContext.tsx'
import { useToast } from '../../src/context/ToastContext.tsx'
import { formatLockedUntil, maskPhoneDisplay, normalizePhone } from '../../src/lib/phone.ts'
import { FONTS } from '../../src/theme/tokens.ts'

type SigninMethod = 'pin' | 'otp'

export default function SignInScreen() {
  const router = useRouter()
  const { tokens, isDark } = useTheme()
  const toast = useToast()
  const { setSessionToken } = useAuth()

  const [method, setMethod] = useState<SigninMethod>('pin')
  const [otpStep, setOtpStep] = useState<'phone' | 'code'>('phone')
  const [phone, setPhone] = useState('')
  const [pin, setPin] = useState('')
  const [otp, setOtp] = useState('')
  const [cooldown, setCooldown] = useState(0)
  const [loading, setLoading] = useState(false)
  const [banner, setBanner] = useState<{ title: string; body: string } | null>(null)

  useEffect(() => {
    if (cooldown <= 0) return
    const t = setTimeout(() => setCooldown((c) => Math.max(0, c - 1)), 1000)
    return () => clearTimeout(t)
  }, [cooldown])

  async function handlePinLogin() {
    const normalized = normalizePhone(phone)
    if (!normalized || pin.length < 4) {
      setBanner({ title: 'Missing credentials', body: 'Enter your mobile number and 4–6 digit PIN.' })
      return
    }
    setLoading(true)
    setBanner(null)
    try {
      const res = await api.auth.login({ phone: normalized, pin })
      setSessionToken(res.token)
      toast.show('Signed in.', 'success')
      router.replace('/(workspace)')
    } catch (e) {
      const err = toApiError(e)
      if (err.status === 423 || err.code === 'LOCKED' || err.code === 'ACCOUNT_LOCKED') {
        const until = formatLockedUntil(err.details)
        setBanner({
          title: 'Account temporarily locked',
          body: until
            ? `${err.message} Try again after ${until}.`
            : err.message,
        })
      } else {
        setBanner({ title: 'Sign-in failed', body: err.message })
      }
    } finally {
      setLoading(false)
    }
  }

  async function handleSendCode() {
    const normalized = normalizePhone(phone)
    if (!normalized) {
      setBanner({ title: 'Missing mobile number', body: 'Enter your registered Nigerian mobile number.' })
      return
    }
    setLoading(true)
    setBanner(null)
    try {
      const res = await api.auth.sendOtp(normalized)
      setOtpStep('code')
      setCooldown(30)
      toast.show(res.otp ? `Sign-in code sent (${res.otp}).` : 'Sign-in code sent.', 'success')
    } catch (e) {
      setBanner({ title: 'Could not send code', body: toApiError(e).message })
    } finally {
      setLoading(false)
    }
  }

  async function handleVerifyCode() {
    const normalized = normalizePhone(phone)
    if (!otp.trim()) {
      setBanner({ title: 'Missing code', body: 'Enter the 6-digit verification code.' })
      return
    }
    setLoading(true)
    setBanner(null)
    try {
      const res = await api.auth.verifyOtp(normalized, otp.trim())
      setSessionToken(res.token)
      toast.show('Signed in.', 'success')
      router.replace('/(workspace)')
    } catch (e) {
      setBanner({ title: 'Verification failed', body: toApiError(e).message })
    } finally {
      setLoading(false)
    }
  }

  const inactivePill = isDark ? tokens.surfaceMuted : tokens.surfaceSubtle

  return (
    <AuthShell backLabel="←  Create a new account" onBack={() => router.replace('/(auth)/create-account')}>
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
          Sign in to Apapo
        </Text>
        <Text style={{ fontFamily: FONTS.regular, fontSize: 16, lineHeight: 23, color: tokens.inkMuted }}>
          Access your linked Nigerian bank accounts, Split-Pay, and Split-Receive.
        </Text>
      </View>

      <View style={[styles.segmented, { backgroundColor: inactivePill }]}>
        {(['pin', 'otp'] as SigninMethod[]).map((m) => {
          const active = method === m
          return (
            <Pressable
              key={m}
              testID={`signin-method-${m}`}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              onPress={() => {
                setMethod(m)
                setOtpStep('phone')
                setBanner(null)
              }}
              style={[styles.segItem, { backgroundColor: active ? tokens.pine : 'transparent' }]}
            >
              <Text style={[styles.segText, { color: active ? '#ffffff' : tokens.inkMuted }]}>
                {m === 'pin' ? 'PIN' : 'One-time code'}
              </Text>
            </Pressable>
          )
        })}
      </View>

      {method === 'pin' ? (
        <View style={{ gap: 16 }}>
          <FieldInput
            testID="signin-phone-input"
            label="Mobile number"
            prefix="+234"
            value={phone}
            onChangeText={(v) => {
              setPhone(v)
              setBanner(null)
            }}
            placeholder="801 234 5678"
            keyboardType="phone-pad"
            mono
            error={Boolean(banner)}
          />
          <FieldInput
            testID="signin-pin-input"
            label="Security PIN"
            value={pin}
            onChangeText={(v) => {
              setPin(v.replace(/\D/g, '').slice(0, 6))
              setBanner(null)
            }}
            placeholder="Enter 4–6 digit PIN"
            keyboardType="number-pad"
            secureTextEntry
            maxLength={6}
            mono
            error={Boolean(banner)}
          />
          {banner ? <AlertBanner testID="signin-error-banner" title={banner.title} body={banner.body} /> : null}
          <AppButton
            testID="signin-submit-btn"
            label="Sign in"
            disabled={!normalizePhone(phone) || pin.length < 4}
            loading={loading}
            onPress={handlePinLogin}
          />
        </View>
      ) : otpStep === 'phone' ? (
        <View style={{ gap: 16 }}>
          <FieldInput
            testID="signin-otp-phone-input"
            label="Mobile number"
            prefix="+234"
            value={phone}
            onChangeText={(v) => {
              setPhone(v)
              setBanner(null)
            }}
            placeholder="801 234 5678"
            keyboardType="phone-pad"
            mono
          />
          {banner ? <AlertBanner testID="signin-error-banner" title={banner.title} body={banner.body} /> : null}
          <AppButton
            testID="signin-send-otp-btn"
            label="Send sign-in code"
            disabled={!normalizePhone(phone)}
            loading={loading}
            onPress={handleSendCode}
          />
        </View>
      ) : (
        <View style={{ gap: 16 }}>
          <Text style={{ fontFamily: FONTS.regular, fontSize: 14, color: tokens.inkMuted }}>
            Enter your sign-in code sent to {maskPhoneDisplay(phone)}.
          </Text>
          <FieldInput
            testID="signin-otp-code-input"
            label="One-time code"
            value={otp}
            onChangeText={(v) => {
              setOtp(v.replace(/\D/g, '').slice(0, 6))
              setBanner(null)
            }}
            placeholder="Enter 6-digit code"
            keyboardType="number-pad"
            maxLength={6}
            mono
          />
          {banner ? <AlertBanner testID="signin-error-banner" title={banner.title} body={banner.body} /> : null}
          <AppButton
            testID="signin-verify-otp-btn"
            label="Verify & sign in"
            disabled={otp.length < 4}
            loading={loading}
            onPress={handleVerifyCode}
          />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setOtpStep('phone')
                setBanner(null)
                setOtp('')
              }}
            >
              <Text style={{ fontFamily: FONTS.semibold, fontSize: 13, color: tokens.teal }}>Use another number</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: cooldown > 0 || loading }}
              onPress={handleSendCode}
              disabled={cooldown > 0 || loading}
            >
              <Text style={{ fontFamily: FONTS.semibold, fontSize: 13, color: tokens.teal }}>
                {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend code'}
              </Text>
            </Pressable>
          </View>
        </View>
      )}
    </AuthShell>
  )
}

const styles = StyleSheet.create({
  segmented: {
    flexDirection: 'row',
    borderRadius: 16,
    padding: 4,
    gap: 4,
  },
  segItem: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 8,
    alignItems: 'center',
  },
  segText: {
    fontFamily: FONTS.semibold,
    fontSize: 13,
  },
})
