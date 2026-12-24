import { useEffect, useRef, useState } from 'react'
import { ScrollView, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import { formatKobo, toApiError } from '@apapo/shared'
import { api } from '../../../src/api/client.ts'
import { PinBoxes } from '../../../src/components/PinBoxes.tsx'
import { AlertBanner, AppButton, Eyebrow, PageTitle, PineCard } from '../../../src/components/ui.tsx'
import { useFlow } from '../../../src/context/FlowContext.tsx'
import { useTheme } from '../../../src/context/ThemeContext.tsx'
import { newIdempotencyKey } from '../../../src/lib/uuid.ts'
import { FONTS, TABULAR_NUMS } from '../../../src/theme/tokens.ts'

export default function SplitPayConfirmPinScreen() {
  const router = useRouter()
  const { tokens } = useTheme()
  const { splitPay, setSplitPay } = useFlow()
  const preview = splitPay.preview
  const recipient = splitPay.recipient

  const [pin, setPin] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const idemRef = useRef<string>(splitPay.idempotencyKey ?? newIdempotencyKey())

  useEffect(() => {
    if (!preview || !recipient) {
      router.replace('/(workspace)/pay')
      return
    }
    if (splitPay.idempotencyKey !== idemRef.current) {
      setSplitPay((prev) => ({ ...prev, idempotencyKey: idemRef.current }))
    }
  }, [])

  if (!preview || !recipient) return null

  const grandTotal = preview.total_amount_kobo + preview.total_fee_kobo
  const validPin = /^\d{4,6}$/.test(pin)

  async function handleConfirm() {
    if (!validPin || !preview || !recipient) return
    setLoading(true)
    setError(null)
    setSplitPay((prev) => (prev.idempotencyKey === idemRef.current ? prev : { ...prev, idempotencyKey: idemRef.current }))
    try {
      const res = await api.splitPay.execute(
        {
          amount_kobo: preview.total_amount_kobo,
          recipient,
          pin,
        },
        idemRef.current,
      )
      setSplitPay((prev) => ({
        ...prev,
        idempotencyKey: idemRef.current,
        paymentId: res.payment_id,
      }))
      router.replace('/(workspace)/pay/result')
    } catch (e) {
      setError(toApiError(e).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32, gap: 16 }}
      keyboardShouldPersistTaps="handled"
    >
      <View style={{ gap: 6 }}>
        <Eyebrow>SPLIT-PAY / STEP 03 OF 04</Eyebrow>
        <PageTitle
          title="Confirm with your PIN"
          subtitle="Use your Apapo PIN to authorize the payment after checking the total."
        />
      </View>

      <PineCard style={{ gap: 8 }}>
        <Text style={{ fontFamily: FONTS.bold, fontSize: 10, letterSpacing: 1.1, color: tokens.inkOnDarkMuted }}>
          RECIPIENT
        </Text>
        <Text style={[{ fontFamily: FONTS.monoMedium, fontSize: 15, color: tokens.inkOnDark }, TABULAR_NUMS]}>
          {splitPay.recipientLabel}
        </Text>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingTop: 4 }}>
          <Text style={{ fontFamily: FONTS.regular, fontSize: 13, color: tokens.inkOnDarkMuted }}>Recipient receives</Text>
          <Text style={[{ fontFamily: FONTS.monoMedium, fontSize: 13, color: tokens.inkOnDark }, TABULAR_NUMS]}>
            {formatKobo(preview.total_amount_kobo)}
          </Text>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text style={{ fontFamily: FONTS.regular, fontSize: 13, color: tokens.inkOnDarkMuted }}>Transfer fee</Text>
          <Text style={[{ fontFamily: FONTS.monoMedium, fontSize: 13, color: tokens.inkOnDark }, TABULAR_NUMS]}>
            {formatKobo(preview.total_fee_kobo)}
          </Text>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 6 }}>
          <Text style={{ fontFamily: FONTS.semibold, fontSize: 14, color: tokens.inkOnDark }}>Total to be debited</Text>
          <Text style={[{ fontFamily: FONTS.monoBold, fontSize: 20, color: tokens.mint }, TABULAR_NUMS]}>
            {formatKobo(grandTotal)}
          </Text>
        </View>
      </PineCard>

      <PinBoxes pin={pin} onChangePin={(v) => { setPin(v); setError(null) }} testIDPrefix="splitpay-pin" />

      {error ? <AlertBanner testID="splitpay-pin-error" title="Authorization failed" body={error} /> : null}

      <AppButton
        testID="splitpay-confirm-btn"
        label={error ? 'Retry — Confirm payment' : 'Confirm payment'}
        disabled={!validPin}
        loading={loading}
        onPress={handleConfirm}
      />

      <AppButton
        variant="secondary"
        label="Back to review"
        disabled={loading}
        onPress={() => router.back()}
      />
    </ScrollView>
  )
}
