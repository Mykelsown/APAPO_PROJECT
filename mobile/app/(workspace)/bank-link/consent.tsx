import { useEffect, useState } from 'react'
import { ScrollView, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import type { ConsentInfo } from '@apapo/shared'
import { api } from '../../../src/api/client.ts'
import { AppButton, Card, Eyebrow, PageTitle, PineCard } from '../../../src/components/ui.tsx'
import { useFlow } from '../../../src/context/FlowContext.tsx'
import { useTheme } from '../../../src/context/ThemeContext.tsx'
import { FONTS, TABULAR_NUMS } from '../../../src/theme/tokens.ts'

const DEFAULT_SCOPES = [
  { id: 'accounts', label: 'Account details\nIdentify the account you choose.' },
  { id: 'balances', label: 'Balances\nSee available funds in Apapo.' },
  { id: 'transactions', label: 'Transactions\nShow activity from the linked account.' },
]

export default function ReviewConsentScreen() {
  const router = useRouter()
  const { tokens } = useTheme()
  const { bankLink } = useFlow()
  const [consent, setConsent] = useState<ConsentInfo | undefined>()

  useEffect(() => {
    if (!bankLink.selectedBank) {
      router.replace('/(workspace)/bank-link')
      return
    }
    api.banks.supported().then((r) => setConsent(r.consent)).catch(() => undefined)
  }, [])

  if (!bankLink.selectedBank) return null

  const scopes = consent?.scopes ?? DEFAULT_SCOPES
  const durationDays = consent?.duration_days ?? 90

  return (
    <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32, gap: 16 }}>
      <View style={{ gap: 6 }}>
        <Eyebrow>OPEN BANKING / 02</Eyebrow>
        <PageTitle
          title="Review bank consent"
          subtitle="Choose whether to share the details listed below with Apapo."
        />
      </View>

      <PineCard style={{ gap: 6 }}>
        <Text style={{ fontFamily: FONTS.display, fontSize: 20, color: '#ffffff' }}>{bankLink.selectedBank}</Text>
        <Text style={[{ fontFamily: FONTS.regular, fontSize: 13, color: tokens.mint }, TABULAR_NUMS]}>
          Open Banking Nigeria consent
        </Text>
        <View style={{ gap: 2 }}>
          <Text style={{ fontFamily: FONTS.regular, fontSize: 13, color: tokens.inkOnDarkMuted }}>
            {durationDays}-day consent
          </Text>
          <Text style={{ fontFamily: FONTS.regular, fontSize: 13, color: tokens.inkOnDarkMuted }}>
            Revocable at any time
          </Text>
        </View>
      </PineCard>

      <View style={{ gap: 10 }}>
        {scopes.map((s) => {
          const parts = s.label.includes('\n') ? s.label.split('\n') : s.label.split('·')
          const [title, desc] = parts.length > 1 ? [parts[0].trim(), parts.slice(1).join(' ').trim()] : [s.id, s.label]
          return (
            <Card key={s.id} style={{ gap: 4 }}>
              <Text style={{ fontFamily: FONTS.semibold, fontSize: 16, color: tokens.ink }}>{title}</Text>
              <Text style={{ fontFamily: FONTS.regular, fontSize: 13, lineHeight: 19, color: tokens.inkMuted }}>
                {desc}
              </Text>
            </Card>
          )
        })}
      </View>

      <AppButton
        testID="consent-agree-btn"
        label="Agree and continue"
        onPress={() => router.push('/(workspace)/bank-link/authorize')}
      />
      <AppButton
        variant="secondary"
        label="Back to bank list"
        onPress={() => router.back()}
      />
    </ScrollView>
  )
}
