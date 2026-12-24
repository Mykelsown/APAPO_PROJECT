import { ScrollView, View } from 'react-native'
import { useRouter } from 'expo-router'
import { AlertBanner, AppButton, Eyebrow, PageTitle } from '../../../src/components/ui.tsx'
import { useFlow } from '../../../src/context/FlowContext.tsx'

export default function BankFailedScreen() {
  const router = useRouter()
  const { bankLink } = useFlow()

  return (
    <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32, gap: 16 }}>
      <View style={{ gap: 6 }}>
        <Eyebrow>OPEN BANKING / RESULT</Eyebrow>
        <PageTitle
          title="Bank connection failed"
          subtitle={`${bankLink.selectedBank || 'The bank'} didn’t confirm the connection. You can try again.`}
        />
      </View>

      <AlertBanner
        testID="bank-failed-banner"
        title="No access was granted"
        body={bankLink.errorMessage || 'No bank data was imported, and no money moved.'}
      />

      <AppButton
        label="Retry connection"
        onPress={() => router.dismissTo('/(workspace)/bank-link/consent')}
      />
      <AppButton
        variant="ghost"
        label="Choose another bank"
        onPress={() => router.dismissTo('/(workspace)/bank-link')}
      />
    </ScrollView>
  )
}
