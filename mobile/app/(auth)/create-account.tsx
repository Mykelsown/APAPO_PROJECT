import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import { toApiError } from '@apapo/shared'
import { api } from '../../src/api/client.ts'
import { AuthShell } from '../../src/components/AuthShell.tsx'
import { AlertBanner, AppButton, FieldInput } from '../../src/components/ui.tsx'
import { useFlow } from '../../src/context/FlowContext.tsx'
import { useTheme } from '../../src/context/ThemeContext.tsx'
import { useToast } from '../../src/context/ToastContext.tsx'
import { normalizePhone } from '../../src/lib/phone.ts'
import { FONTS } from '../../src/theme/tokens.ts'

export default function CreateAccountScreen() {
  const router = useRouter()
  const { tokens } = useTheme()
  const toast = useToast()
  const { onboarding, setOnboarding } = useFlow()
  const [phone, setPhone] = useState(onboarding.phone)
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const normalized = normalizePhone(phone)
  const canSubmit = normalized.length >= 10 && !loading

  async function handleSendOtp() {
    if (!normalized) {
      setErrorMsg('Please enter your Nigerian mobile number.')
      return
    }
    setLoading(true)
    setErrorMsg(null)
    try {
      const res = await api.auth.sendOtp(normalized)
      setOnboarding((prev) => ({ ...prev, phone: normalized }))
      toast.show(res.otp ? `Verification code sent (${res.otp}).` : 'Verification code sent to your mobile number.', 'success')
      router.push('/(auth)/verify-phone')
    } catch (e) {
      const err = toApiError(e)
      setErrorMsg(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell
      backLabel="←  Back to Apapo"
      onBack={() => router.replace('/(auth)/sign-in')}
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
          Create your Apapo account
        </Text>
        <Text style={{ fontFamily: FONTS.regular, fontSize: 16, lineHeight: 23, color: tokens.inkMuted }}>
          Start with the Nigerian mobile number you want to use with Apapo.
        </Text>
      </View>

      <FieldInput
        testID="onboarding-phone-input"
        label="Mobile number"
        prefix="+234"
        value={phone}
        onChangeText={(v) => {
          setPhone(v)
          setErrorMsg(null)
        }}
        placeholder="Enter mobile number"
        keyboardType="phone-pad"
        error={Boolean(errorMsg)}
      />

      {errorMsg ? <AlertBanner testID="create-account-error" title="Could not send code" body={errorMsg} /> : null}

      <Text style={{ fontFamily: FONTS.regular, fontSize: 13, lineHeight: 18, color: tokens.inkMuted }}>
        By continuing, you agree to the Terms of use and acknowledge the Privacy notice.
      </Text>

      <AppButton
        testID="send-otp-btn"
        label="Send verification code"
        disabled={!canSubmit}
        loading={loading}
        onPress={handleSendOtp}
      />

      <Pressable
        testID="go-sign-in-link"
        accessibilityRole="link"
        onPress={() => router.replace('/(auth)/sign-in')}
        hitSlop={8}
      >
        <Text style={{ fontFamily: FONTS.semibold, fontSize: 14, lineHeight: 20, color: tokens.teal }}>
          Already have an account? Sign in
        </Text>
      </Pressable>
    </AuthShell>
  )
}
