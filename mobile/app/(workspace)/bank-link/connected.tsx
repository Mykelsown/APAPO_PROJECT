import { ScrollView, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import { AppButton, Card, Eyebrow, PageTitle, PineCard } from '../../../src/components/ui.tsx'
import { useFlow } from '../../../src/context/FlowContext.tsx'
import { useTheme } from '../../../src/context/ThemeContext.tsx'
import { FONTS, TABULAR_NUMS } from '../../../src/theme/tokens.ts'

export default function BankConnectedScreen() {
  const router = useRouter()
  const { tokens } = useTheme()
  const { bankLink, resetBankLink } = useFlow()

  return (
    <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32, gap: 16 }}>
      <View style={{ gap: 6 }}>
        <Eyebrow>OPEN BANKING / COMPLETE</Eyebrow>
        <PageTitle
          title="Bank connected"
          subtitle={`${bankLink.selectedBank || 'Your bank'} is connected and ready to use in Apapo.`}
        />
      </View>

      <PineCard style={{ gap: 8 }}>
        <View style={{ gap: 2 }}>
          <Text style={{ fontFamily: FONTS.semibold, fontSize: 13, color: tokens.mint }}>
            {bankLink.selectedBank || 'Bank'}
          </Text>
          <Text style={{ fontFamily: FONTS.regular, fontSize: 13, color: tokens.inkOnDarkMuted }}>
            Consent active
          </Text>
        </View>
        <Text style={[{ fontFamily: FONTS.regular, fontSize: 14, color: '#ffffff' }, TABULAR_NUMS]}>
          Account {bankLink.linkedAccountNumber || '••••'}
        </Text>
      </PineCard>

      <Card subtle style={{ gap: 4 }}>
        <Text style={{ fontFamily: FONTS.semibold, fontSize: 14, color: tokens.ink }}>Your bank is ready</Text>
        <Text style={{ fontFamily: FONTS.regular, fontSize: 13, lineHeight: 19, color: tokens.inkMuted }}>
          From the dashboard you can check balances and activity or link another bank.
        </Text>
      </Card>

      <AppButton
        testID="bank-connected-dashboard-btn"
        label="View my dashboard"
        onPress={() => {
          resetBankLink()
          router.dismissTo('/(workspace)')
        }}
      />
    </ScrollView>
  )
}
