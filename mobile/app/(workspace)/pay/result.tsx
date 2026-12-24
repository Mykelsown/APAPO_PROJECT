import { useEffect, useRef, useState } from 'react'
import { ActivityIndicator, ScrollView, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import { formatKobo, toApiError, type PaymentState, type PaymentStatus } from '@apapo/shared'
import { api } from '../../../src/api/client.ts'
import { AlertBanner, AppButton, Card, Eyebrow, PageTitle, PineCard } from '../../../src/components/ui.tsx'
import { useFlow } from '../../../src/context/FlowContext.tsx'
import { useTheme } from '../../../src/context/ThemeContext.tsx'
import { FONTS, TABULAR_NUMS } from '../../../src/theme/tokens.ts'

const POLLING_STATES: PaymentState[] = ['planned', 'collecting', 'sending', 'needs_attention']

export default function SplitPayResultScreen() {
  const router = useRouter()
  const { tokens } = useTheme()
  const { splitPay, resetSplitPay } = useFlow()
  const paymentId = splitPay.paymentId
  const preview = splitPay.preview
  const hadPaymentRef = useRef(Boolean(paymentId))

  const [status, setStatus] = useState<PaymentStatus | null>(splitPay.result ?? null)
  const [checking, setChecking] = useState(false)
  const [pollError, setPollError] = useState<string | null>(null)
  const [pollNonce, setPollNonce] = useState(0)
  const prevPollNonceRef = useRef(0)

  useEffect(() => {
    if (paymentId) hadPaymentRef.current = true
    if (!paymentId) {
      if (!hadPaymentRef.current) {
        router.replace('/(workspace)/pay')
      }
      return
    }
    let active = true
    let timer: ReturnType<typeof setTimeout>

    async function tick() {
      try {
        const next = await api.splitPay.status(paymentId!)
        if (!active) return
        setStatus(next)
        setPollError(null)
        if (POLLING_STATES.includes(next.state)) {
          timer = setTimeout(tick, 2000)
        }
      } catch (e) {
        if (!active) return
        setPollError(toApiError(e).message)
      }
    }

    const isManualRestart = pollNonce !== prevPollNonceRef.current
    prevPollNonceRef.current = pollNonce
    if (isManualRestart) {
      timer = setTimeout(tick, 2000)
    } else {
      void tick()
    }
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [paymentId, router, pollNonce])

  async function manualRefresh() {
    if (!paymentId || checking) return
    setChecking(true)
    try {
      const next = await api.splitPay.status(paymentId)
      setStatus(next)
      setPollError(null)
      if (POLLING_STATES.includes(next.state)) {
        setPollNonce((n) => n + 1)
      }
    } catch (e) {
      setPollError(toApiError(e).message)
    } finally {
      setChecking(false)
    }
  }

  if (!paymentId || !preview) return null

  const state = status?.state ?? 'collecting'
  const totalDebited = preview.total_amount_kobo + preview.total_fee_kobo
  const legs = status?.legs ?? preview.legs.map((l) => ({
    account_id: l.account_id,
    bank_name: l.bank_name,
    amount_kobo: l.amount_kobo,
    state: 'pending' as const,
  }))

  // 1. Reversal Pending (needs_attention)
  if (state === 'needs_attention') {
    return (
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32, gap: 16 }}>
        <View style={{ gap: 6 }}>
          <Eyebrow>SPLIT-PAY / STEP 04 OF 04</Eyebrow>
          <PageTitle title="Reversal in progress" subtitle={status?.message || 'Completing automatic rollback across banks.'} />
        </View>

        <AlertBanner
          testID="reversal-pending-banner"
          title="Do not try again until the reversal is complete"
          body="One funding leg could not complete, so Apapo is returning debited funds automatically."
        />

        <Card style={{ gap: 10 }}>
          {legs.map((l) => (
            <View
              key={l.account_id}
              style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}
            >
              <Text style={{ fontFamily: FONTS.semibold, fontSize: 13, color: tokens.ink }}>
                {l.bank_name ?? l.account_id}
              </Text>
              <Text style={{ fontFamily: FONTS.semibold, fontSize: 12, color: tokens.peachInk }}>
                {l.state === 'reversed' ? 'Returned' : l.state === 'failed' ? 'Not debited' : 'Refund pending'}
              </Text>
            </View>
          ))}
        </Card>

        <AppButton
          label="Check reversal status"
          loading={checking}
          onPress={manualRefresh}
        />
        {pollError ? <AlertBanner testID="reversal-poll-error" title="Status check failed" body={pollError} actionLabel="Retry" onAction={manualRefresh} /> : null}
      </ScrollView>
    )
  }

  // 2. Reversal Complete (rolled_back)
  if (state === 'rolled_back') {
    const totalRefunded = legs
      .filter((l) => l.state === 'reversed')
      .reduce((sum, l) => sum + l.amount_kobo, 0)
    return (
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32, gap: 16 }}>
        <View style={{ gap: 6 }}>
          <Eyebrow>SPLIT-PAY / STEP 04 OF 04</Eyebrow>
          <PageTitle
            title="Reversal complete"
            subtitle={status?.message || 'Payment did not go through. Your money has been returned.'}
          />
        </View>

        <AlertBanner
          testID="reversal-complete-banner"
          tone="mint"
          title="Reversal complete"
          body={`Total refunded: ${formatKobo(totalRefunded)} · Net debit after reversal: ₦0.00`}
        />

        <Card style={{ gap: 10 }}>
          {legs.map((l) => (
            <View
              key={l.account_id}
              style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}
            >
              <Text style={{ fontFamily: FONTS.semibold, fontSize: 13, color: tokens.ink }}>
                {l.bank_name ?? l.account_id}
              </Text>
              <Text style={{ fontFamily: FONTS.semibold, fontSize: 12, color: tokens.teal }}>
                {l.state === 'reversed' ? 'Returned' : 'Not debited'}
              </Text>
            </View>
          ))}
        </Card>

        <AppButton
          label="Try again"
          onPress={() => {
            resetSplitPay()
            router.dismissTo('/(workspace)/pay')
          }}
        />
        <AppButton
          variant="secondary"
          label="Back to dashboard"
          onPress={() => {
            resetSplitPay()
            router.dismissTo('/(workspace)')
          }}
        />
      </ScrollView>
    )
  }

  // 3. Completed Receipt (1052:5867)
  if (state === 'completed') {
    return (
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32, gap: 16 }}>
        <View style={{ gap: 6 }}>
          <Eyebrow>SPLIT-PAY / STEP 04 OF 04</Eyebrow>
          <PageTitle
            title="Payment successful"
            subtitle="Your Split-Pay receipt shows what was delivered and how it was funded."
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
            <Text style={{ fontFamily: FONTS.semibold, fontSize: 14, color: tokens.inkOnDark }}>Total debited</Text>
            <Text style={[{ fontFamily: FONTS.monoBold, fontSize: 20, color: tokens.mint }, TABULAR_NUMS]}>
              {formatKobo(totalDebited)}
            </Text>
          </View>
        </PineCard>

        <Card style={{ gap: 10 }}>
          <Eyebrow>BANK DEBITS</Eyebrow>
          {legs.map((l) => (
            <View
              key={l.account_id}
              style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}
            >
              <Text style={{ fontFamily: FONTS.semibold, fontSize: 14, color: tokens.ink }}>
                {l.bank_name ?? l.account_id}
              </Text>
              <Text style={[{ fontFamily: FONTS.monoMedium, fontSize: 14, color: tokens.ink }, TABULAR_NUMS]}>
                {formatKobo(l.amount_kobo)}
              </Text>
            </View>
          ))}
          <Text
            testID="receipt-reference"
            style={[
              { fontFamily: FONTS.monoRegular, fontSize: 12, color: tokens.inkMuted, paddingTop: 6 },
              TABULAR_NUMS,
            ]}
          >
            Receipt · {paymentId}
          </Text>
        </Card>

        <AppButton
          testID="splitpay-done-btn"
          label="Done"
          onPress={() => {
            resetSplitPay()
            router.dismissTo('/(workspace)')
          }}
        />
        <AppButton
          variant="secondary"
          label="New Split-Pay"
          onPress={() => {
            resetSplitPay()
            router.dismissTo('/(workspace)/pay')
          }}
        />
      </ScrollView>
    )
  }

  // 4. Processing (planned / collecting / sending)
  return (
    <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32, gap: 16 }}>
      <View style={{ gap: 6 }}>
        <Eyebrow>SPLIT-PAY / STEP 04 OF 04</Eyebrow>
        <PageTitle
          title="Your payment is processing"
          subtitle={status?.message || 'Checking bank debits before confirming delivery.'}
        />
      </View>

      <Card subtle style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <ActivityIndicator size="small" color={tokens.teal} />
        <Text style={{ flex: 1, fontFamily: FONTS.medium, fontSize: 13, color: tokens.ink }}>
          Wait for a final result before trying again.
        </Text>
      </Card>

      <Card style={{ gap: 10 }}>
        {[
          { label: 'PIN confirmed', badge: 'Complete' },
          {
            label: 'Checking bank debits',
            badge: legs.every((l) => l.state === 'collected') ? 'Complete' : 'In progress',
          },
          {
            label: 'Recipient credit',
            badge: state === 'sending' ? 'Sending' : 'Pending',
          },
        ].map((step) => (
          <View
            key={step.label}
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              borderWidth: 1,
              borderColor: tokens.borderCard,
              borderRadius: 12,
              padding: 12,
            }}
          >
            <Text style={{ fontFamily: FONTS.semibold, fontSize: 13, color: tokens.ink }}>{step.label}</Text>
            <Text style={{ fontFamily: FONTS.semibold, fontSize: 12, color: tokens.teal }}>{step.badge}</Text>
          </View>
        ))}
      </Card>

      {pollError ? <AlertBanner title="Status check failed" body={pollError} actionLabel="Retry" onAction={manualRefresh} /> : null}
    </ScrollView>
  )
}
