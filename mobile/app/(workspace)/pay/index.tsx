import { useCallback, useEffect, useRef, useState } from 'react'
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native'
import { useFocusEffect, useRouter } from 'expo-router'
import {
  describeRecipient,
  formatKobo,
  parseNairaToKobo,
  toApiError,
  type Account,
  type RecentRecipient,
  type Recipient,
  type SupportedBank,
} from '@apapo/shared'
import { api } from '../../../src/api/client.ts'
import {
  AlertBanner,
  AppButton,
  Card,
  Eyebrow,
  FieldInput,
  ModalSheet,
  PageTitle,
  PineCard,
} from '../../../src/components/ui.tsx'
import { useFlow } from '../../../src/context/FlowContext.tsx'
import { useTheme } from '../../../src/context/ThemeContext.tsx'
import { FONTS, TABULAR_NUMS } from '../../../src/theme/tokens.ts'

const PRESETS = ['10,000', '50,000', '100,000', '150,000']

export default function SplitPayEntryScreen() {
  const router = useRouter()
  const { tokens } = useTheme()
  const { splitPay, setSplitPay } = useFlow()

  const [accounts, setAccounts] = useState<Account[]>([])
  const [banks, setBanks] = useState<SupportedBank[]>([])
  const [recent, setRecent] = useState<RecentRecipient[]>([])
  const [loadingInit, setLoadingInit] = useState(true)
  const [hasLoaded, setHasLoaded] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)

  const [mode, setMode] = useState<'bank' | 'phone'>(splitPay.recipient?.apapo_phone ? 'phone' : 'bank')
  const [amount, setAmount] = useState(splitPay.amountText)
  const [bankCode, setBankCode] = useState(splitPay.recipient?.bank_code ?? '')
  const [accountNumber, setAccountNumber] = useState(splitPay.recipient?.account_number ?? '')
  const [accountName, setAccountName] = useState(splitPay.recipient?.account_name ?? '')
  const [phone, setPhone] = useState(splitPay.recipient?.apapo_phone ?? '')
  const [lookupResult, setLookupResult] = useState<{ display_name: string } | null>(
    splitPay.recipient?.masked_display_name ? { display_name: splitPay.recipient.masked_display_name } : null,
  )
  const [lookupLoading, setLookupLoading] = useState(false)
  const [lookupError, setLookupError] = useState<string | null>(null)
  const [recentHint, setRecentHint] = useState<string | null>(null)
  const [bankModalOpen, setBankModalOpen] = useState(false)
  const [methodModalOpen, setMethodModalOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const prevActiveRef = useRef(Boolean(splitPay.preview || splitPay.paymentId))

  useEffect(() => {
    const isActive = Boolean(splitPay.preview || splitPay.paymentId)
    if (prevActiveRef.current && !isActive && !splitPay.amountText && !splitPay.recipient) {
      setMode('bank')
      setAmount('')
      setBankCode('')
      setAccountNumber('')
      setAccountName('')
      setPhone('')
      setLookupResult(null)
      setLookupError(null)
      setRecentHint(null)
      setError(null)
    }
    prevActiveRef.current = isActive
  }, [splitPay])

  const load = useCallback(async () => {
    setLoadError(null)
    try {
      const [acctsRes, banksRes, recentRes] = await Promise.all([
        api.accounts.list(),
        api.banks.supported(),
        api.recipients.recent(8).catch(() => ({ recipients: [] })),
      ])
      setAccounts(acctsRes.accounts)
      setBanks(banksRes.banks.filter((b) => b.supported && b.code))
      setRecent(recentRes.recipients)
      setHasLoaded(true)
    } catch (e) {
      setLoadError(toApiError(e).message)
    } finally {
      setLoadingInit(false)
    }
  }, [])

  useFocusEffect(
    useCallback(() => {
      void load()
    }, [load]),
  )

  useEffect(() => {
    if (mode !== 'phone') return
    const clean = phone.trim().replace(/\s+/g, '')
    if (!/^(0\d{10}|\+234\d{10})$/.test(clean)) {
      setLookupResult(null)
      setLookupError(null)
      return
    }
    let active = true
    setLookupLoading(true)
    setLookupError(null)
    api.users
      .lookup(clean)
      .then((res) => {
        if (active) setLookupResult({ display_name: res.user.display_name })
      })
      .catch((e) => {
        if (active) {
          setLookupResult(null)
          setLookupError(toApiError(e).message)
        }
      })
      .finally(() => {
        if (active) setLookupLoading(false)
      })
    return () => {
      active = false
    }
  }, [mode, phone])

  if (loadingInit) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="large" color={tokens.teal} />
      </View>
    )
  }

  if (loadError && !hasLoaded) {
    return (
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32, gap: 16 }}>
        <PageTitle title="Split-Pay" subtitle="Make one payment using funds from multiple linked banks." />
        <AlertBanner testID="splitpay-load-error" title="Could not load Split-Pay" body={loadError} />
        <AppButton label="Retry" onPress={() => void load()} />
      </ScrollView>
    )
  }

  if (accounts.length === 0) {
    return (
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32, gap: 16 }}>
        <PageTitle title="Split-Pay" subtitle="Make one payment using funds from multiple linked banks." />
        <PineCard style={{ gap: 12 }}>
          <Text style={{ fontFamily: FONTS.bold, fontSize: 10, letterSpacing: 1.1, color: tokens.mint }}>
            SPLIT-PAY
          </Text>
          <Text style={{ fontFamily: FONTS.bold, fontSize: 24, lineHeight: 30, color: '#ffffff' }}>
            No banks available to fund a payment
          </Text>
          <Text style={{ fontFamily: FONTS.regular, fontSize: 14, lineHeight: 20, color: tokens.inkOnDarkMuted }}>
            Link a bank first. Apapo can combine funds when you have more than one linked account.
          </Text>
          <AppButton
            variant="mint"
            pill
            label="Link a bank  →"
            onPress={() => router.push('/(workspace)/bank-link')}
          />
        </PineCard>
      </ScrollView>
    )
  }

  const kobo = parseNairaToKobo(amount)
  const selectedBank = banks.find((b) => b.code === bankCode)
  const accountOk = /^\d{10}$/.test(accountNumber)
  const cleanPhone = phone.trim().replace(/\s+/g, '')
  const phoneOk = /^(0\d{10}|\+234\d{10})$/.test(cleanPhone) && Boolean(lookupResult)
  const canCalculate = kobo !== null && kobo > 0 && (mode === 'bank' ? Boolean(bankCode) && accountOk : phoneOk) && !busy

  const totalAvailable = accounts.reduce((s, a) => s + a.balance_kobo, 0)

  function pickRecent(r: RecentRecipient) {
    if (r.recipient_type === 'apapo') {
      setMode('phone')
      if (r.apapo_phone) {
        setPhone(r.apapo_phone)
        if (r.masked_display_name) setLookupResult({ display_name: r.masked_display_name })
        setRecentHint(null)
      } else {
        setPhone('')
        setLookupResult(null)
        setLookupError(null)
        setRecentHint(
          `Selected ${r.masked_display_name || 'Apapo user'}. Re-enter their Apapo phone number to verify and pay.`,
        )
      }
    } else if (r.bank_code) {
      setMode('bank')
      setBankCode(r.bank_code)
      setAccountName(r.account_name ?? '')
      if (r.account_number && /^\d{10}$/.test(r.account_number)) {
        setAccountNumber(r.account_number)
        setRecentHint(null)
      } else {
        setAccountNumber('')
        setRecentHint(
          `Selected ${r.account_name || r.bank_code}${r.account_number ? ` (${r.account_number})` : ''}. Re-enter the full 10-digit account number.`,
        )
      }
    }
    setError(null)
  }

  async function handleCalculate() {
    if (!kobo || kobo <= 0) {
      setError('Enter a valid amount in Naira.')
      return
    }
    const recipient: Recipient =
      mode === 'bank'
        ? {
            bank_code: bankCode,
            account_number: accountNumber,
            ...(accountName.trim() ? { account_name: accountName.trim() } : {}),
            recipient_type: 'outside',
          }
        : {
            apapo_phone: cleanPhone,
            recipient_type: 'apapo',
            masked_display_name: lookupResult?.display_name,
          }
    setBusy(true)
    setError(null)
    try {
      const preview = await api.splitPay.preview({ amount_kobo: kobo, recipient })
      setSplitPay(() => ({
        amountText: amount,
        recipient,
        recipientLabel: describeRecipient(preview.recipient ?? recipient),
        preview,
        idempotencyKey: undefined,
        paymentId: undefined,
        result: undefined,
      }))
      router.push('/(workspace)/pay/review')
    } catch (e) {
      setError(toApiError(e).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32, gap: 16 }}
      keyboardShouldPersistTaps="handled"
    >
      <View style={{ gap: 6 }}>
        <Eyebrow>SPLIT-PAY / STEP 01 OF 04</Eyebrow>
        <PageTitle title="Amount & recipient" subtitle="Enter an amount and choose who you want to pay." />
      </View>

      <Card subtle style={{ gap: 14 }}>
        <FieldInput
          testID="splitpay-amount-input"
          label="Transfer amount (NGN)"
          prefix="₦"
          value={amount}
          onChangeText={(v) => {
            setAmount(v)
            setSplitPay((prev) => ({ ...prev, amountText: v }))
            setError(null)
          }}
          placeholder="0.00"
          keyboardType="decimal-pad"
          mono
        />

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {PRESETS.map((p) => (
            <Pressable
              key={p}
              accessibilityRole="button"
              onPress={() => {
                setAmount(p)
                setSplitPay((prev) => ({ ...prev, amountText: p }))
                setError(null)
              }}
              style={{
                borderWidth: 1,
                borderColor: tokens.borderCard,
                backgroundColor: tokens.surface,
                borderRadius: 14,
                paddingHorizontal: 10,
                paddingVertical: 5,
              }}
            >
              <Text style={[{ fontFamily: FONTS.monoMedium, fontSize: 12, color: tokens.ink }, TABULAR_NUMS]}>
                ₦{p}
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={{ gap: 7 }}>
          <Text style={{ fontFamily: FONTS.semibold, fontSize: 14, color: tokens.ink }}>Recipient method</Text>
          <Pressable
            testID="splitpay-method-picker"
            accessibilityRole="button"
            onPress={() => setMethodModalOpen(true)}
            style={{
              backgroundColor: tokens.surface,
              borderColor: tokens.borderInput,
              borderWidth: 1,
              borderRadius: 11,
              padding: 14,
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <Text style={{ fontFamily: FONTS.regular, fontSize: 15, color: tokens.ink }}>
              {mode === 'bank' ? 'Bank account' : 'Apapo phone (P2P)'}
            </Text>
            <Text style={{ fontFamily: FONTS.semibold, fontSize: 12, color: tokens.teal }}>Change</Text>
          </Pressable>
        </View>

        {mode === 'bank' ? (
          <>
            <View style={{ gap: 7 }}>
              <Text style={{ fontFamily: FONTS.semibold, fontSize: 14, color: tokens.ink }}>Recipient bank</Text>
              <Pressable
                testID="splitpay-bank-picker"
                accessibilityRole="button"
                onPress={() => setBankModalOpen(true)}
                style={{
                  backgroundColor: tokens.surface,
                  borderColor: tokens.borderInput,
                  borderWidth: 1,
                  borderRadius: 11,
                  padding: 14,
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <Text
                  style={{
                    fontFamily: FONTS.regular,
                    fontSize: 15,
                    color: selectedBank ? tokens.ink : tokens.inkMuted,
                  }}
                >
                  {selectedBank ? selectedBank.name : 'Choose a bank'}
                </Text>
                <Text style={{ fontFamily: FONTS.semibold, fontSize: 12, color: tokens.teal }}>Select</Text>
              </Pressable>
            </View>

            <FieldInput
              testID="splitpay-account-input"
              label="Recipient account number"
              value={accountNumber}
              onChangeText={(v) => {
                setAccountNumber(v.replace(/\D/g, '').slice(0, 10))
                setRecentHint(null)
                setError(null)
              }}
              placeholder="Enter 10 digits"
              keyboardType="number-pad"
              maxLength={10}
              mono
            />

            {recentHint ? <AlertBanner testID="splitpay-recent-hint" title="Complete recipient details" body={recentHint} /> : null}

            <FieldInput
              testID="splitpay-account-name-input"
              label="Recipient name (optional)"
              value={accountName}
              onChangeText={setAccountName}
              placeholder="e.g. Kola Stores"
            />
          </>
        ) : (
          <View style={{ gap: 8 }}>
            <FieldInput
              testID="splitpay-phone-input"
              label="Apapo phone number"
              value={phone}
              onChangeText={(v) => {
                setPhone(v)
                setRecentHint(null)
                setError(null)
              }}
              placeholder="08012345678 or +2348012345678"
              keyboardType="phone-pad"
              mono
            />
            {recentHint ? <AlertBanner testID="splitpay-recent-hint" title="Complete recipient details" body={recentHint} /> : null}
            {lookupLoading ? (
              <Text style={{ fontFamily: FONTS.regular, fontSize: 12, color: tokens.inkMuted }}>
                Looking up Apapo handle…
              </Text>
            ) : lookupResult ? (
              <AlertBanner tone="mint" title={`Verified: ${lookupResult.display_name}`} />
            ) : lookupError ? (
              <AlertBanner title="Apapo user not found" body={lookupError} />
            ) : null}
          </View>
        )}
      </Card>

      {recent.length > 0 ? (
        <Card style={{ gap: 8 }}>
          <Text style={{ fontFamily: FONTS.semibold, fontSize: 13, color: tokens.ink }}>Recent recipients</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {recent.map((r, i) => (
              <Pressable
                key={i}
                accessibilityRole="button"
                onPress={() => pickRecent(r)}
                style={{
                  borderWidth: 1,
                  borderColor: tokens.borderCard,
                  backgroundColor: tokens.surfaceSubtle,
                  borderRadius: 12,
                  paddingHorizontal: 10,
                  paddingVertical: 7,
                }}
              >
                <Text style={{ fontFamily: FONTS.semibold, fontSize: 12, color: tokens.ink }}>
                  {r.masked_display_name || r.account_name || r.apapo_phone || r.account_number}
                </Text>
              </Pressable>
            ))}
          </View>
        </Card>
      ) : null}

      <Card style={{ gap: 4 }}>
        <Text style={{ fontFamily: FONTS.bold, fontSize: 14, color: tokens.ink }}>Before you confirm</Text>
        <Text style={{ fontFamily: FONTS.regular, fontSize: 13, lineHeight: 19, color: tokens.inkMuted }}>
          Review how much each bank will debit, plus any fees. Available across {accounts.length} linked accounts:{' '}
          {formatKobo(totalAvailable)}.
        </Text>
      </Card>

      {error ? <AlertBanner testID="splitpay-entry-error" title="Cannot calculate split" body={error} /> : null}

      <AppButton
        testID="splitpay-calculate-btn"
        label="Calculate Split-Pay plan"
        disabled={!canCalculate}
        loading={busy}
        onPress={handleCalculate}
      />

      <ModalSheet visible={methodModalOpen} title="Recipient method" onClose={() => setMethodModalOpen(false)}>
        {[
          { key: 'bank' as const, title: 'Bank account', desc: 'Send to any Nigerian bank account (10-digit NUBAN)' },
          { key: 'phone' as const, title: 'Apapo phone (P2P)', desc: 'Lookup and pay another Apapo user by mobile number' },
        ].map((item) => (
          <Pressable
            key={item.key}
            accessibilityRole="button"
            onPress={() => {
              setMode(item.key)
              setRecentHint(null)
              setMethodModalOpen(false)
            }}
            style={{
              borderWidth: 1,
              borderColor: mode === item.key ? tokens.borderSelected : tokens.borderCard,
              backgroundColor: mode === item.key ? tokens.surfaceSubtle : tokens.surface,
              borderRadius: 12,
              padding: 13,
              gap: 3,
            }}
          >
            <Text style={{ fontFamily: FONTS.bold, fontSize: 14, color: tokens.ink }}>{item.title}</Text>
            <Text style={{ fontFamily: FONTS.regular, fontSize: 12, color: tokens.inkMuted }}>{item.desc}</Text>
          </Pressable>
        ))}
      </ModalSheet>

      <ModalSheet visible={bankModalOpen} title="Choose recipient bank" onClose={() => setBankModalOpen(false)}>
        {banks.map((b) => (
          <Pressable
            key={b.code ?? b.name}
            testID={`bank-option-${b.code ?? b.name}`}
            accessibilityRole="button"
            onPress={() => {
              setBankCode(b.code ?? '')
              setBankModalOpen(false)
            }}
            style={{
              borderWidth: 1,
              borderColor: bankCode === b.code ? tokens.borderSelected : tokens.borderCard,
              backgroundColor: bankCode === b.code ? tokens.surfaceSubtle : tokens.surface,
              borderRadius: 12,
              padding: 13,
              flexDirection: 'row',
              justifyContent: 'space-between',
            }}
          >
            <Text style={{ fontFamily: FONTS.semibold, fontSize: 14, color: tokens.ink }}>{b.name}</Text>
            <Text style={{ fontFamily: FONTS.monoRegular, fontSize: 12, color: tokens.teal }}>{b.code}</Text>
          </Pressable>
        ))}
      </ModalSheet>
    </ScrollView>
  )
}
