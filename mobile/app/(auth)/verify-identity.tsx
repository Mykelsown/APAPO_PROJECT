import { useState } from 'react'
import { Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import { toApiError } from '@apapo/shared'
import { api } from '../../src/api/client.ts'
import { AuthShell } from '../../src/components/AuthShell.tsx'
import { AlertBanner, AppButton, Card, FieldInput } from '../../src/components/ui.tsx'
import { useFlow } from '../../src/context/FlowContext.tsx'
import { useTheme } from '../../src/context/ThemeContext.tsx'
import { useToast } from '../../src/context/ToastContext.tsx'
import { FONTS } from '../../src/theme/tokens.ts'

export default function VerifyIdentityScreen() {
  const router = useRouter()
  const { tokens } = useTheme()
  const toast = useToast()
  const { setOnboarding } = useFlow()
  const [bvn, setBvn] = useState('')
  const [loading, setLoading] = useState(false)
  const [bvnError, setBvnError] = useState<string | null>(null)

  async function handleSubmitBvn() {
    if (bvn.length !== 11) {
      setBvnError('Enter your 11-digit Bank Verification Number.')
      return
    }
    setLoading(true)
    setBvnError(null)
    try {
      const res = await api.auth.submitBvn(bvn)
      if (!res.verified) {
        setBvnError('Re-enter the 11-digit number from your bank.')
        return
      }
      setOnboarding((prev) => ({ ...prev, bvn }))
      toast.show(res.name ? `Identity verified: ${res.name}` : 'Identity verified.', 'success')
      router.push('/(auth)/set-pin')
    } catch (e) {
      setBvnError(toApiError(e).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell
      backLabel="←  Back to phone verification"
      onBack={() => router.back()}
      progressStep="identity"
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
          Verify your identity
        </Text>
        <Text style={{ fontFamily: FONTS.regular, fontSize: 16, lineHeight: 23, color: tokens.inkMuted }}>
          Enter your 11-digit Bank Verification Number (BVN) to verify your identity.
        </Text>
      </View>

      <FieldInput
        testID="bvn-input"
        label="Bank Verification Number"
        value={bvn}
        onChangeText={(v) => {
          setBvn(v.replace(/\D/g, '').slice(0, 11))
          setBvnError(null)
        }}
        placeholder="Enter 11 digits"
        keyboardType="number-pad"
        maxLength={11}
        mono
        error={Boolean(bvnError)}
      />

      {bvnError ? (
        <AlertBanner testID="bvn-error-banner" title="BVN could not be verified" body={bvnError} />
      ) : null}

      <Card subtle style={{ gap: 4 }}>
        <Text style={{ fontFamily: FONTS.semibold, fontSize: 14, color: tokens.ink }}>Your BVN stays private</Text>
        <Text style={{ fontFamily: FONTS.regular, fontSize: 13, lineHeight: 19, color: tokens.inkMuted }}>
          It is used for identity verification and is never displayed back to you.
        </Text>
      </Card>

      <AppButton
        testID="verify-bvn-btn"
        label="Verify identity"
        disabled={bvn.length !== 11}
        loading={loading}
        onPress={handleSubmitBvn}
      />
    </AuthShell>
  )
}
