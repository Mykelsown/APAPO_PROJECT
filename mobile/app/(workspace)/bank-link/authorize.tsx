import { useEffect, useState } from 'react'
import { ScrollView, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import { toApiError } from '@apapo/shared'
import { api } from '../../../src/api/client.ts'
import { AppButton, Card, Eyebrow, PageTitle } from '../../../src/components/ui.tsx'
import { useFlow } from '../../../src/context/FlowContext.tsx'
import { useTheme } from '../../../src/context/ThemeContext.tsx'
import { useToast } from '../../../src/context/ToastContext.tsx'
import { FONTS } from '../../../src/theme/tokens.ts'

export default function AuthorizeBankScreen() {
  const router = useRouter()
  const { tokens } = useTheme()
  const toast = useToast()
  const { bankLink, setBankLink, removeRevokedThisSession } = useFlow()
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!bankLink.selectedBank) {
      router.replace('/(workspace)/bank-link')
    }
  }, [])

  if (!bankLink.selectedBank) return null

  async function handleAuthorize() {
    setSubmitting(true)
    try {
      const res = await api.banks.link({ bank_name: bankLink.selectedBank, consent: true })
      removeRevokedThisSession(bankLink.selectedBank)
      setBankLink((prev) => ({
        ...prev,
        linkedAccountNumber: res.masked_number,
        errorMessage: '',
      }))
      toast.show(`${bankLink.selectedBank} connected.`, 'success')
      router.replace('/(workspace)/bank-link/connected')
    } catch (e) {
      const msg = toApiError(e).message
      setBankLink((prev) => ({ ...prev, errorMessage: msg }))
      router.replace('/(workspace)/bank-link/failed')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32, gap: 16 }}>
      <View style={{ gap: 6 }}>
        <Eyebrow>OPEN BANKING / 03</Eyebrow>
        <PageTitle
          title={`Continue at ${bankLink.selectedBank}`}
          subtitle="Approve read & payment initiation consent to finish connecting your account to Apapo."
        />
      </View>

      <Card subtle style={{ gap: 6 }}>
        <Text style={{ fontFamily: FONTS.semibold, fontSize: 16, color: tokens.ink }}>
          Secure Open Banking authorization
        </Text>
        <Text style={{ fontFamily: FONTS.regular, fontSize: 13, lineHeight: 19, color: tokens.inkMuted }}>
          Apapo never sees or stores your bank password or PIN. Consent is scoped strictly to the permissions you approved.
        </Text>
      </Card>

      <AppButton
        testID="authorize-bank-submit-btn"
        label={`Authorize ${bankLink.selectedBank}`}
        loading={submitting}
        onPress={handleAuthorize}
      />

      <AppButton
        variant="ghost"
        label="Cancel connection"
        disabled={submitting}
        onPress={() => {
          setBankLink((prev) => ({
            ...prev,
            errorMessage: `${bankLink.selectedBank} authorization was cancelled before access was granted.`,
          }))
          router.replace('/(workspace)/bank-link/failed')
        }}
      />
    </ScrollView>
  )
}
