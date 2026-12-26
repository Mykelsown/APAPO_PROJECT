import { useEffect, useState } from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import { formatKobo, toApiError, type Account, type ShieldAlert } from '@apapo/shared'
import { api } from '../../../src/api/client.ts'
import { RibbonFlow } from '../../../src/components/RibbonFlow.tsx'
import { AlertBanner, AppButton, Card, Eyebrow, ModalSheet, PageTitle, PineCard } from '../../../src/components/ui.tsx'
import { useFlow } from '../../../src/context/FlowContext.tsx'
import { useTheme } from '../../../src/context/ThemeContext.tsx'
import { useToast } from '../../../src/context/ToastContext.tsx'
import { FONTS, TABULAR_NUMS } from '../../../src/theme/tokens.ts'

export default function SplitPayReviewScreen() {
  const router = useRouter()
  const { tokens } = useTheme()
  const toast = useToast()
  const { splitPay } = useFlow()
  const preview = splitPay.preview

  const [accounts, setAccounts] = useState<Account[]>([])
  const [ackRisk, setAckRisk] = useState(false)
  const [ackDuplicate, setAckDuplicate] = useState(false)
  const [shieldAlert, setShieldAlert] = useState<ShieldAlert | null>(null)
  const [shieldModalOpen, setShieldModalOpen] = useState(false)

  useEffect(() => {
    if (!preview) {
      router.replace('/(workspace)/pay')
      return
    }
    api.accounts.list().then((r) => setAccounts(r.accounts)).catch(() => undefined)
    api.safeSend
      .shieldCheck(preview.total_amount_kobo)
      .then((res) => {
        if (res.alert) setShieldAlert(res.alert)
      })
      .catch(() => undefined)
  }, [])

  if (!preview) return null

  const usedIds = new Set(preview.legs.map((l) => l.account_id))
  const unusedBanks = accounts.filter((a) => !usedIds.has(a.account_id)).map((a) => a.bank_name)
  const high = preview.risk_tier === 'high'
  const unknown = preview.risk_tier === 'unknown'
  const hasShield = preview.shield_warning || Boolean(shieldAlert)
  const blocked = (high && !ackRisk) || (preview.duplicate_warning && !ackDuplicate)
  const grandTotal = preview.total_amount_kobo + preview.total_fee_kobo

  const ribbonLegs = [
    ...preview.legs.map((l) => ({
      id: l.account_id,
      share: preview.total_amount_kobo > 0 ? l.amount_kobo / preview.total_amount_kobo : 0.5,
      active: true,
    })),
    ...unusedBanks.slice(0, Math.max(0, 4 - preview.legs.length)).map((name) => ({
      id: `unused-${name}`,
      share: 0,
      active: false,
    })),
  ]

  async function handleDismissShield() {
    if (!shieldAlert?.credit_id) {
      setShieldModalOpen(false)
      return
    }
    try {
      await api.safeSend.shieldDismiss(shieldAlert.credit_id)
      setShieldAlert(null)
      setShieldModalOpen(false)
      toast.show('Wrong-transfer alert dismissed.', 'info')
    } catch (e) {
      toast.show(toApiError(e).message, 'error')
    }
  }

  async function handleReportRecipient() {
    const rec = splitPay.recipient
    if (!rec?.bank_code || !rec?.account_number) {
      toast.show('Recipient bank details required to file report.', 'info')
      return
    }
    try {
      await api.safeSend.report({
        recipient: { bank_code: rec.bank_code, account_number: rec.account_number },
        evidence_ref: shieldAlert?.credit_id ?? `preview-${Date.now()}`,
      })
      toast.show('Recipient reported to Safe Send.', 'success')
      setShieldModalOpen(false)
    } catch (e) {
      toast.show(toApiError(e).message, 'error')
    }
  }

  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32, gap: 16 }}
    >
      <View style={{ gap: 6 }}>
        <Eyebrow>SPLIT-PAY / STEP 02 OF 04</Eyebrow>
        <PageTitle
          title="Review split"
          subtitle={`Check the recipient and planned debits from ${preview.legs.length} funding ${preview.legs.length === 1 ? 'bank' : 'banks'}.`}
        />
      </View>

      <PineCard style={{ gap: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={{ fontFamily: FONTS.display, fontSize: 20, color: '#ffffff' }}>Funding map</Text>
          <View
            style={{
              backgroundColor: high ? tokens.peach : tokens.pineTile,
              borderRadius: 14,
              paddingHorizontal: 10,
              paddingVertical: 4,
            }}
          >
            <Text
              style={{
                fontFamily: FONTS.semibold,
                fontSize: 13,
                color: high ? '#042f2e' : tokens.mint,
              }}
            >
              {high ? 'High risk' : unknown ? 'Unverified' : 'Safe Send: Low'}
            </Text>
          </View>
        </View>

        <Text style={{ fontFamily: FONTS.regular, fontSize: 13, color: tokens.inkOnDarkMuted }}>
          {preview.legs.length} of your {Math.max(accounts.length, preview.legs.length)} linked banks fund this payment.
        </Text>

        <RibbonFlow legs={ribbonLegs} />

        <View style={{ gap: 10 }}>
          {preview.legs.map((leg) => {
            const initials =
              leg.bank_name
                .split(/\s+/)
                .slice(0, 2)
                .map((w) => w[0])
                .join('')
                .toUpperCase() || '?'
            return (
              <View
                key={leg.account_id}
                style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}
              >
                <View
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 8,
                    backgroundColor: '#245e50',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Text style={{ fontFamily: FONTS.semibold, fontSize: 13, color: tokens.mint }}>
                    {initials}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: FONTS.semibold, fontSize: 14, color: '#ffffff' }}>
                    {leg.bank_name}
                  </Text>
                  <Text style={[{ fontFamily: FONTS.regular, fontSize: 13, color: tokens.inkOnDarkMuted }, TABULAR_NUMS]}>
                    Includes {formatKobo(leg.fee_kobo)} transfer fee
                  </Text>
                </View>
                <Text style={[{ fontFamily: FONTS.semibold, fontSize: 14, color: '#ffffff' }, TABULAR_NUMS]}>
                  {formatKobo(leg.amount_kobo + leg.fee_kobo)}
                </Text>
              </View>
            )
          })}
        </View>

        {unusedBanks.length > 0 ? (
          <Text style={{ fontFamily: FONTS.regular, fontSize: 13, color: tokens.inkOnDarkMuted }}>
            {unusedBanks.join(' and ')} {unusedBanks.length === 1 ? 'is' : 'are'} not used.
          </Text>
        ) : null}
      </PineCard>

      {unknown ? (
        <AlertBanner
          title="Unverified beneficiary"
          body="This recipient has limited history on the Apapo network. Double-check the account details before confirming."
        />
      ) : null}

      {high ? (
        <AlertBanner
          testID="high-risk-banner"
          title="High Risk Recipient Detected"
          body="This account has been flagged for fraudulent activity. Apapo strongly recommends cancelling."
        >
          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: ackRisk }}
            onPress={() => setAckRisk((v) => !v)}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: 6 }}
          >
            <View
              style={{
                width: 20,
                height: 20,
                borderRadius: 5,
                borderWidth: 1.5,
                borderColor: tokens.peachInk,
                backgroundColor: ackRisk ? tokens.peachInk : 'transparent',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {ackRisk ? <Text style={{ color: '#ffffff', fontSize: 13 }}>✓</Text> : null}
            </View>
            <Text style={{ flex: 1, fontFamily: FONTS.semibold, fontSize: 13, color: tokens.peachInk }}>
              I accept personal liability for continuing this transfer.
            </Text>
          </Pressable>
        </AlertBanner>
      ) : null}

      {hasShield ? (
        <AlertBanner
          testID="scam-shield-banner"
          title={shieldAlert?.title ?? 'Scam Shield: Wrong-transfer alert'}
          body={shieldAlert?.message ?? 'Matches a recent unverified deposit. Check before returning funds.'}
          actionLabel="View advice"
          onAction={() => setShieldModalOpen(true)}
        />
      ) : null}

      {preview.duplicate_warning ? (
        <AlertBanner
          testID="duplicate-warning-banner"
          title="Possible duplicate transfer"
          body="You sent this exact amount to this recipient recently."
        >
          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: ackDuplicate }}
            onPress={() => setAckDuplicate((v) => !v)}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: 6 }}
          >
            <View
              style={{
                width: 20,
                height: 20,
                borderRadius: 5,
                borderWidth: 1.5,
                borderColor: tokens.peachInk,
                backgroundColor: ackDuplicate ? tokens.peachInk : 'transparent',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {ackDuplicate ? <Text style={{ color: '#ffffff', fontSize: 13 }}>✓</Text> : null}
            </View>
            <Text style={{ flex: 1, fontFamily: FONTS.semibold, fontSize: 13, color: tokens.peachInk }}>
              This is an intentional second payment.
            </Text>
          </Pressable>
        </AlertBanner>
      ) : null}

      <Card style={{ gap: 10 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: FONTS.semibold, fontSize: 16, color: tokens.ink }}>
              {splitPay.recipientLabel}
            </Text>
            <Text style={{ fontFamily: FONTS.regular, fontSize: 13, color: tokens.inkMuted }}>
              {splitPay.recipient?.apapo_phone ? 'Apapo P2P' : 'Bank account'}
            </Text>
          </View>
        </View>
        <View style={{ borderTopWidth: 1, borderTopColor: tokens.borderCard, paddingTop: 10, gap: 8 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ fontFamily: FONTS.regular, fontSize: 13, color: tokens.inkMuted }}>Recipient receives</Text>
            <Text style={[{ fontFamily: FONTS.semibold, fontSize: 13, color: tokens.ink }, TABULAR_NUMS]}>
              {formatKobo(preview.total_amount_kobo)}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ fontFamily: FONTS.regular, fontSize: 13, color: tokens.inkMuted }}>Transfer fee</Text>
            <Text style={[{ fontFamily: FONTS.semibold, fontSize: 13, color: tokens.ink }, TABULAR_NUMS]}>
              {formatKobo(preview.total_fee_kobo)}
            </Text>
          </View>
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              borderTopWidth: 1,
              borderTopColor: tokens.borderCard,
              paddingTop: 8,
            }}
          >
            <Text style={{ fontFamily: FONTS.semibold, fontSize: 14, color: tokens.ink }}>Total to be debited</Text>
            <Text style={[{ fontFamily: FONTS.semibold, fontSize: 16, color: tokens.ink }, TABULAR_NUMS]}>
              {formatKobo(grandTotal)}
            </Text>
          </View>
        </View>
      </Card>

      <View style={{ flexDirection: 'row', gap: 10 }}>
        <AppButton
          variant="secondary"
          label="← Edit details"
          onPress={() => router.back()}
          style={{ flex: 1 }}
        />
        <AppButton
          testID="splitpay-continue-pin-btn"
          variant="pine"
          label="Continue to PIN  →"
          disabled={blocked}
          onPress={() => router.push('/(workspace)/pay/confirm-pin')}
          style={{ flex: 1.4 }}
        />
      </View>

      <ModalSheet
        visible={shieldModalOpen}
        title="Scam Shield protection"
        onClose={() => setShieldModalOpen(false)}
      >
        <Text style={{ fontFamily: FONTS.regular, fontSize: 14, lineHeight: 20, color: tokens.ink }}>
          {shieldAlert?.message ??
            'Never return an unexpected deposit via a separate transfer. Let the sender contact their bank for an official recall.'}
        </Text>
        <AppButton variant="secondary" label="Dismiss alert" onPress={handleDismissShield} />
        <AppButton variant="danger" label="Report suspected scam" onPress={handleReportRecipient} />
      </ModalSheet>
    </ScrollView>
  )
}
