import { Pressable, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import { AuthShell } from '../../src/components/AuthShell.tsx'
import { AppButton, Card } from '../../src/components/ui.tsx'
import { useFlow } from '../../src/context/FlowContext.tsx'
import { useTheme } from '../../src/context/ThemeContext.tsx'
import { FONTS } from '../../src/theme/tokens.ts'

export default function AccountReadyScreen() {
  const router = useRouter()
  const { tokens } = useTheme()
  const { resetOnboarding } = useFlow()

  return (
    <AuthShell topStatusLabel="Setup complete" progressStep="complete">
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
          Your account is ready
        </Text>
        <Text style={{ fontFamily: FONTS.regular, fontSize: 16, lineHeight: 23, color: tokens.inkMuted }}>
          You’ve verified your identity and set your security PIN. Link a bank to see your first balance in Apapo.
        </Text>
      </View>

      <Card subtle style={{ gap: 6 }}>
        <View style={{ gap: 2 }}>
          <Text style={{ fontFamily: FONTS.semibold, fontSize: 14, color: tokens.ink }}>
            Identity verified
          </Text>
          <Text style={{ fontFamily: FONTS.semibold, fontSize: 14, color: tokens.ink }}>
            PIN set
          </Text>
        </View>
        <Text style={{ fontFamily: FONTS.regular, fontSize: 13, lineHeight: 19, color: tokens.inkMuted }}>
          Linking a bank is a separate step. You’ll review what the bank shares before granting access.
        </Text>
      </Card>

      <AppButton
        testID="ready-link-bank-btn"
        label="Link a bank"
        onPress={() => {
          resetOnboarding()
          router.replace('/(workspace)/bank-link')
        }}
      />

      <Pressable
        testID="ready-dashboard-btn"
        accessibilityRole="link"
        onPress={() => {
          resetOnboarding()
          router.replace('/(workspace)')
        }}
        hitSlop={8}
      >
        <Text style={{ fontFamily: FONTS.semibold, fontSize: 14, lineHeight: 20, color: tokens.teal }}>
          Go to dashboard instead
        </Text>
      </Pressable>
    </AuthShell>
  )
}
