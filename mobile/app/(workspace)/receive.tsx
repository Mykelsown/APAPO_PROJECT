import { useCallback, useRef, useState } from 'react'
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native'
import { useFocusEffect, useRouter } from 'expo-router'
import {
  formatKobo,
  parseNairaToKobo,
  timeAgo,
  toApiError,
  type Account,
  type DestinationInput,
  type ReconciliationResponse,
  type SplitReceiveRules,
  type SplitReceiveRun,
  type SupportedBank,
} from '@apapo/shared'
import { api } from '../../src/api/client.ts'
import { rememberExternalBeneficiaries, resolveExternalAccountNumber } from '../../src/api/session.ts'
import {
  AlertBanner,
  AppButton,
  Card,
  FieldInput,
  ModalSheet,
  PageTitle,
  PineCard,
} from '../../src/components/ui.tsx'
import { useTheme } from '../../src/context/ThemeContext.tsx'
import { useToast } from '../../src/context/ToastContext.tsx'
import { FONTS, TABULAR_NUMS } from '../../src/theme/tokens.ts'

type SubTab = 'rules' | 'runs' | 'ledger'

interface ReceiveData {
  rules: SplitReceiveRules | null
  accounts: Account[]
  runs: SplitReceiveRun[]
  reconciliation: ReconciliationResponse
  supportedBanks: SupportedBank[]
}

export default function SplitReceiveScreen() {
  const router = useRouter()
  const { tokens } = useTheme()
  const toast = useToast()

  const [tab, setTab] = useState<SubTab>('rules')
  const [data, setData] = useState<ReceiveData | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Rules builder state
  const [receivingId, setReceivingId] = useState('')
  const [destinations, setDestinations] = useState<DestinationInput[]>([])
  const [consent, setConsent] = useState(false)
  const [pin, setPin] = useState('')
  const [simNaira, setSimNaira] = useState('100,000')
  const [saving, setSaving] = useState(false)
  const [scanning, setScanning] = useState(false)
  const [simulating, setSimulating] = useState(false)
  const [simulateSupported, setSimulateSupported] = useState(true)
  const [bankPickerOpen, setBankPickerOpen] = useState(false)
  const [destEditorIdx, setDestEditorIdx] = useState<number | null>(null)
  const [destMode, setDestMode] = useState<'percent' | 'fixed'>('percent')
  const [percentDraft, setPercentDraft] = useState('')
  const [fixedDraft, setFixedDraft] = useState('')
  const [extBankCode, setExtBankCode] = useState('')
  const [extAccountNumber, setExtAccountNumber] = useState('')
  const [extAccountName, setExtAccountName] = useState('')
  const [destEditorError, setDestEditorError] = useState<string | null>(null)
  const [ruleNotice, setRuleNotice] = useState<string | null>(null)
  const receivingIdRef = useRef(receivingId)
  receivingIdRef.current = receivingId
  const destinationsRef = useRef(destinations)
  destinationsRef.current = destinations

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true)
    else setLoading(true)
    setError(null)
    try {
      const [rulesRes, acctsRes, runsRes, recRes, banksRes] = await Promise.all([
        api.splitReceive.getRules(),
        api.accounts.list(),
        api.splitReceive.runs(20),
        api.splitReceive.reconciliation(),
        api.banks.supported().catch(() => ({ banks: [] })),
      ])
      setData({
        rules: rulesRes.rules,
        accounts: acctsRes.accounts,
        runs: runsRes.runs,
        reconciliation: recRes,
        supportedBanks: banksRes.banks.filter((b) => b.supported && b.code),
      })
      const validIds = new Set(acctsRes.accounts.map((a) => a.account_id))
      if (rulesRes.rules) {
        const validReceiving = validIds.has(rulesRes.rules.receiving_account_id)
        const nextReceivingId = validReceiving
          ? rulesRes.rules.receiving_account_id
          : (acctsRes.accounts[0]?.account_id ?? '')
        setReceivingId(nextReceivingId)

        const hydrated = rulesRes.rules.destinations.map((d) =>
          d.beneficiary
            ? {
                ...d,
                beneficiary: {
                  ...d.beneficiary,
                  account_number: resolveExternalAccountNumber(
                    d.beneficiary.bank_code,
                    d.beneficiary.account_number,
                    d.beneficiary.account_name,
                  ),
                },
              }
            : d,
        )
        const filtered = hydrated.filter(
          (d) => !d.account_id || (validIds.has(d.account_id) && d.account_id !== nextReceivingId),
        )
        setDestinations(filtered)
        setConsent(rulesRes.rules.active)
        setRuleNotice(
          filtered.length < hydrated.length
            ? 'Removed a conflicting or revoked linked-account target so it matches your current receiving account.'
            : null,
        )
      } else {
        setConsent(false)
        const currentReceiving = receivingIdRef.current
        const nextReceivingId =
          currentReceiving && validIds.has(currentReceiving)
            ? currentReceiving
            : (acctsRes.accounts[0]?.account_id ?? '')
        setReceivingId(nextReceivingId)
        const currentDests = destinationsRef.current
        const filtered = currentDests.filter(
          (d) => !d.account_id || (validIds.has(d.account_id) && d.account_id !== nextReceivingId),
        )
        if (filtered.length !== currentDests.length) {
          setDestinations(filtered)
          setRuleNotice(
            'Removed a conflicting or revoked linked-account target so it matches your current receiving account.',
          )
        } else {
          setRuleNotice(null)
        }
      }
    } catch (e) {
      const msg = toApiError(e).message
      setError(msg)
      toast.show(msg, 'error')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [toast])

  useFocusEffect(
    useCallback(() => {
      void load()
    }, [load]),
  )

  if (loading && !data) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="large" color={tokens.teal} />
      </View>
    )
  }

  if (error && !data) {
    return (
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32, gap: 16 }}>
        <PageTitle
          title="Split-Receive"
          subtitle="Set rules to route bank-confirmed deposits automatically."
        />
        <AlertBanner testID="receive-load-error" title="Could not load Split-Receive" body={error} />
        <AppButton label="Retry" onPress={() => void load()} />
      </ScrollView>
    )
  }

  const accounts = data?.accounts ?? []
  const rules = data?.rules ?? null
  const runs = data?.runs ?? []
  const reconciliation = data?.reconciliation
  const supportedBanks = data?.supportedBanks ?? []

  if (accounts.length === 0) {
    return (
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32, gap: 16 }}>
        <PageTitle
          title="Split-Receive"
          subtitle="Set rules to route bank-confirmed deposits automatically."
        />
        <PineCard style={{ gap: 12 }}>
          <Text style={{ fontFamily: FONTS.semibold, fontSize: 13, color: tokens.mint }}>
            SPLIT-RECEIVE
          </Text>
          <Text style={{ fontFamily: FONTS.display, fontSize: 28, lineHeight: 30, color: '#ffffff' }}>
            No receiving account yet
          </Text>
          <Text style={{ fontFamily: FONTS.regular, fontSize: 14, lineHeight: 20, color: tokens.inkOnDarkMuted }}>
            Link a bank account first so Apapo can watch for confirmed deposits and split them automatically.
          </Text>
          <AppButton variant="mint" pill label="Link a bank  →" onPress={() => router.push('/(workspace)/bank-link')} />
        </PineCard>
      </ScrollView>
    )
  }

  const selectedReceiving = accounts.find((a) => a.account_id === receivingId)
  const testKobo = parseNairaToKobo(simNaira) ?? 10_000_000
  const totalPercent = destinations.reduce((s, d) => s + (d.percent ?? 0), 0)
  const routedKobo = destinations.reduce((s, d) => {
    if (d.percent) return s + Math.round((testKobo * d.percent) / 100)
    if (d.fixed_kobo) return s + d.fixed_kobo
    return s
  }, 0)
  const retainedKobo = Math.max(0, testKobo - routedKobo)
  const retainedPct = testKobo > 0 ? Math.max(0, Math.round((retainedKobo / testKobo) * 100)) : 100

  function destLabel(d: DestinationInput, showMaskedHint = false): string {
    if (d.account_id) {
      const a = accounts.find((x) => x.account_id === d.account_id)
      return a ? `${a.bank_name} (${a.masked_number})` : d.account_id
    }
    if (!d.beneficiary) return 'External account'
    const isMasked = !/^\d{10}$/.test(d.beneficiary.account_number)
    return showMaskedHint && isMasked
      ? `${d.beneficiary.account_name} (${d.beneficiary.bank_code}) — ${d.beneficiary.account_number} (re-enter NUBAN)`
      : `${d.beneficiary.account_name} (${d.beneficiary.bank_code})`
  }

  function addDestination() {
    if (destinations.length >= 4) {
      toast.show('Maximum 4 destinations allowed.', 'error')
      return
    }
    const available = accounts.find(
      (a) => a.account_id !== receivingId && !destinations.some((d) => d.account_id === a.account_id),
    )
    if (available) {
      setDestinations([...destinations, { account_id: available.account_id, percent: 20 }])
    } else {
      const usedExt = new Set(
        destinations
          .filter((d) => d.beneficiary)
          .map((d) => `${d.beneficiary!.bank_code}/${d.beneficiary!.account_number}`),
      )
      const bankCodes =
        supportedBanks.length > 0
          ? supportedBanks.map((b) => b.code!).filter(Boolean)
          : ['zenith', 'apex', 'delta', 'harbor']
      let n = destinations.filter((d) => d.beneficiary).length + 1
      let code = bankCodes[(n - 1) % bankCodes.length] ?? 'zenith'
      let acct = String(1000000002 + n)
      while (usedExt.has(`${code}/${acct}`)) {
        n += 1
        code = bankCodes[(n - 1) % bankCodes.length] ?? 'zenith'
        acct = String(1000000002 + n)
      }
      setDestinations([
        ...destinations,
        {
          beneficiary: {
            bank_code: code,
            account_number: acct,
            account_name: `Reserve Target ${n}`,
          },
          fixed_kobo: 500_000,
        },
      ])
    }
  }

  function openDestEditor(idx: number) {
    const d = destinations[idx]
    if (!d) return
    setDestEditorIdx(idx)
    setDestMode(d.fixed_kobo !== undefined && d.percent === undefined ? 'fixed' : 'percent')
    setPercentDraft(String(d.percent ?? 20))
    setFixedDraft(String(Math.round((d.fixed_kobo ?? 500_000) / 100)))
    const rawAcct = d.beneficiary?.account_number ?? ''
    const isMasked = Boolean(d.beneficiary && !/^\d{10}$/.test(rawAcct))
    setExtBankCode(d.beneficiary?.bank_code ?? (supportedBanks[0]?.code ?? 'zenith'))
    setExtAccountNumber(isMasked ? '' : rawAcct)
    setExtAccountName(d.beneficiary?.account_name ?? '')
    setDestEditorError(
      isMasked ? `Saved as ${rawAcct}. Re-enter the full 10-digit account number.` : null,
    )
  }

  function handleSaveDestEdit() {
    if (destEditorIdx === null) return
    const current = destinations[destEditorIdx]
    if (!current) return

    let updated: DestinationInput
    if (destMode === 'percent') {
      const pct = Number(percentDraft)
      if (!percentDraft.trim() || !Number.isInteger(pct) || pct < 1 || pct > 100) {
        setDestEditorError('Enter a percentage between 1 and 100.')
        return
      }
      updated = { ...current, percent: pct, fixed_kobo: undefined }
    } else {
      const kobo = parseNairaToKobo(fixedDraft)
      if (kobo === null || kobo <= 0) {
        setDestEditorError('Enter a fixed amount greater than ₦0.')
        return
      }
      updated = { ...current, fixed_kobo: kobo, percent: undefined }
    }

    if (current.beneficiary) {
      const bank = extBankCode.trim()
      const acct = extAccountNumber.trim()
      const name = extAccountName.trim()
      if (!bank) {
        setDestEditorError('Choose or enter a destination bank.')
        return
      }
      if (!/^\d{10}$/.test(acct)) {
        setDestEditorError('Enter a valid 10-digit account number.')
        return
      }
      if (!name) {
        setDestEditorError('Enter the beneficiary account name.')
        return
      }
      const duplicate = destinations.some(
        (other, i) =>
          i !== destEditorIdx &&
          other.beneficiary &&
          other.beneficiary.bank_code === bank &&
          other.beneficiary.account_number === acct,
      )
      if (duplicate) {
        setDestEditorError('This external bank account is already in your targets.')
        return
      }
      updated = {
        ...updated,
        beneficiary: { bank_code: bank, account_number: acct, account_name: name },
      }
    }

    setDestinations(destinations.map((d, i) => (i === destEditorIdx ? updated : d)))
    setDestEditorIdx(null)
  }

  function applyPreset(preset: 'sme' | 'family' | 'wealth') {
    const others = accounts.filter((a) => a.account_id !== receivingId)
    if (others.length === 0) {
      toast.show('Link a second bank account to use multi-account presets.', 'info')
      return
    }
    setRuleNotice(null)
    if (preset === 'sme') {
      const next: DestinationInput[] = [{ account_id: others[0].account_id, percent: 30 }]
      if (others[1]) next.push({ account_id: others[1].account_id, percent: 10 })
      setDestinations(next)
      toast.show('Applied SME 60/30/10 preset.', 'success')
    } else if (preset === 'family') {
      setDestinations([{ account_id: others[0].account_id, percent: 25 }])
      toast.show('Applied Family 75/25 preset.', 'success')
    } else {
      const next: DestinationInput[] = [{ account_id: others[0].account_id, percent: 30 }]
      if (others[1]) next.push({ account_id: others[1].account_id, percent: 20 })
      setDestinations(next)
      toast.show('Applied 50/30/20 Plan preset.', 'success')
    }
  }

  async function handleSaveRules() {
    if (!receivingId) {
      toast.show('Choose a receiving account.', 'error')
      return
    }
    if (destinations.length === 0) {
      toast.show('Add at least one destination target.', 'error')
      return
    }
    if (totalPercent > 100) {
      toast.show('Total percentage cannot exceed 100%.', 'error')
      return
    }
    if (!consent) {
      toast.show('Standing authorisation consent is required.', 'error')
      return
    }
    if (pin.length < 4) {
      toast.show('Enter your 4–6 digit PIN to activate rules.', 'error')
      return
    }
    if (destinations.some((d) => d.beneficiary && !/^\d{10}$/.test(d.beneficiary.account_number))) {
      toast.show(
        'Tap Edit on masked external targets to re-enter their 10-digit account number before saving.',
        'error',
      )
      return
    }
    setSaving(true)
    try {
      await api.splitReceive.setRules({
        receiving_account_id: receivingId,
        destinations,
        standing_consent: true,
        pin,
      })
      rememberExternalBeneficiaries(
        destinations
          .map((d) => d.beneficiary)
          .filter((b): b is NonNullable<typeof b> => Boolean(b)),
      )
      setRuleNotice(null)
      setPin('')
      toast.show('Split-Receive rules activated.', 'success')
      await load()
    } catch (e) {
      toast.show(toApiError(e).message, 'error')
    } finally {
      setSaving(false)
    }
  }

  async function handleDisableRules() {
    setSaving(true)
    try {
      await api.splitReceive.disableRules()
      toast.show('Split-Receive rules paused.', 'info')
      await load()
    } catch (e) {
      toast.show(toApiError(e).message, 'error')
    } finally {
      setSaving(false)
    }
  }

  async function handleScan() {
    setScanning(true)
    try {
      const res = await api.splitReceive.scan()
      toast.show(
        res.new_runs.length > 0
          ? `Found ${res.new_runs.length} new confirmed credit(s).`
          : 'Scan complete. No new confirmed credits found.',
        'success',
      )
      await load()
    } catch (e) {
      toast.show(toApiError(e).message, 'error')
    } finally {
      setScanning(false)
    }
  }

  async function handleRetryRun(runId: string) {
    try {
      await api.splitReceive.retryRun(runId)
      toast.show('Retried failed shares.', 'success')
      await load()
    } catch (e) {
      toast.show(toApiError(e).message, 'error')
    }
  }

  async function handleSimulateCredit(verified: boolean) {
    setSimulating(true)
    try {
      const res = await api.splitReceive.simulateCredit({
        amount_kobo: testKobo,
        sender_name: verified ? 'Ada Stores Ltd' : 'Unknown Sender',
        verified,
        account_id: receivingId || undefined,
      })
      if (!verified) {
        toast.show('Unverified deposit arrived and was safely ignored.', 'info')
      } else if (res.scan && res.scan.new_runs.length > 0) {
        toast.show(`Credit received. Run ${res.scan.new_runs[0]} created.`, 'success')
        setTab('runs')
      } else {
        toast.show('Credit simulated.', 'success')
      }
      await load()
    } catch (e) {
      const err = toApiError(e)
      if (err.status === 404) {
        setSimulateSupported(false)
      } else {
        toast.show(err.message, 'error')
      }
    } finally {
      setSimulating(false)
    }
  }

  const editingDest = destEditorIdx !== null ? destinations[destEditorIdx] : null

  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 36, gap: 16 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void load(true)} />}
    >
      <PageTitle
        title="Split-Receive"
        subtitle="Set rules to route bank-confirmed deposits automatically."
      />

      {/* Sub-navigation pills: Rules | Runs (N) | Ledger */}
      <View
        style={{
          flexDirection: 'row',
          backgroundColor: tokens.surfaceSubtle,
          borderRadius: 20,
          padding: 4,
          gap: 4,
        }}
      >
        {[
          { id: 'rules' as SubTab, label: 'Rules' },
          { id: 'runs' as SubTab, label: `Runs (${runs.length})` },
          { id: 'ledger' as SubTab, label: 'Ledger' },
        ].map((item) => {
          const active = tab === item.id
          return (
            <Pressable
              key={item.id}
              testID={`receive-tab-${item.id}`}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              onPress={() => setTab(item.id)}
              style={{
                flex: 1,
                backgroundColor: active ? tokens.pine : 'transparent',
                borderRadius: 16,
                paddingVertical: 7,
                alignItems: 'center',
              }}
            >
              <Text style={{ fontFamily: FONTS.semibold, fontSize: 13, color: active ? '#ffffff' : tokens.ink }}>
                {item.label}
              </Text>
            </Pressable>
          )
        })}
      </View>

      {tab === 'rules' ? (
        <View style={{ gap: 16 }}>
          {rules?.active ? (
            <AlertBanner
              tone="mint"
              title="Automatic routing is active"
              body={`Watching ${selectedReceiving?.bank_name ?? 'receiving account'} across ${rules.destinations.length} target(s).`}
              actionLabel="Pause rule"
              onAction={handleDisableRules}
            />
          ) : null}

          {ruleNotice ? (
            <AlertBanner testID="receive-adjusted-notice" title="Rules adjusted" body={ruleNotice} />
          ) : null}

          {/* 1. Receiving account */}
          <Card style={{ gap: 10 }}>
            <Text style={{ fontFamily: FONTS.semibold, fontSize: 16, color: tokens.ink }}>1. Receiving account</Text>
            <Text style={{ fontFamily: FONTS.regular, fontSize: 13, lineHeight: 19, color: tokens.inkMuted }}>
              Only confirmed credits arriving in this account are eligible.
            </Text>
            <Pressable
              testID="receive-bank-picker"
              accessibilityRole="button"
              onPress={() => setBankPickerOpen(true)}
              style={{
                backgroundColor: tokens.surfaceSubtle,
                borderRadius: 12,
                paddingVertical: 13,
                paddingHorizontal: 14,
                alignItems: 'center',
              }}
            >
              <Text style={{ fontFamily: FONTS.semibold, fontSize: 14, color: tokens.ink }}>
                {selectedReceiving
                  ? `${selectedReceiving.bank_name} (${selectedReceiving.masked_number})  ↓`
                  : 'Choose a linked bank account  ↓'}
              </Text>
            </Pressable>
          </Card>

          {/* 2. Distribution rules */}
          <Card style={{ gap: 12 }}>
            <Text style={{ fontFamily: FONTS.semibold, fontSize: 16, color: tokens.ink }}>2. Distribution rules</Text>
            <Text style={{ fontFamily: FONTS.regular, fontSize: 13, lineHeight: 19, color: tokens.inkMuted }}>
              {destinations.length === 0
                ? 'No destinations added. Confirmed deposits remain in the receiving account.'
                : `Routing ${totalPercent}% across ${destinations.length} target(s).`}
            </Text>

            {/* Presets */}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {[
                { key: 'sme' as const, label: 'SME 60/30/10' },
                { key: 'family' as const, label: 'Family 75/25' },
                { key: 'wealth' as const, label: '50/30/20 Plan' },
              ].map((p) => (
                <Pressable
                  key={p.key}
                  accessibilityRole="button"
                  onPress={() => applyPreset(p.key)}
                  style={{
                    borderWidth: 1,
                    borderColor: tokens.borderCard,
                    backgroundColor: tokens.surfaceSubtle,
                    borderRadius: 14,
                    paddingHorizontal: 10,
                    paddingVertical: 5,
                  }}
                >
                  <Text style={{ fontFamily: FONTS.semibold, fontSize: 13, color: tokens.teal }}>{p.label}</Text>
                </Pressable>
              ))}
            </View>

            {destinations.map((d, idx) => (
              <View
                key={idx}
                style={{
                  borderWidth: 1,
                  borderColor: tokens.borderCard,
                  borderRadius: 12,
                  padding: 12,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                }}
              >
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: FONTS.semibold, fontSize: 13, color: tokens.ink }}>
                    {destLabel(d, true)}
                  </Text>
                  <Text style={[{ fontFamily: FONTS.semibold, fontSize: 13, color: tokens.teal }, TABULAR_NUMS]}>
                    {d.percent !== undefined ? `${d.percent}% of credit` : formatKobo(d.fixed_kobo ?? 0)}
                  </Text>
                </View>
                <Pressable
                  testID={`receive-edit-target-${idx}`}
                  accessibilityRole="button"
                  onPress={() => openDestEditor(idx)}
                  style={{ paddingHorizontal: 8, paddingVertical: 4 }}
                >
                  <Text style={{ fontFamily: FONTS.semibold, fontSize: 13, color: tokens.teal }}>Edit</Text>
                </Pressable>
                <Pressable
                  testID={`receive-remove-target-${idx}`}
                  accessibilityRole="button"
                  onPress={() => setDestinations(destinations.filter((_, i) => i !== idx))}
                  style={{ paddingHorizontal: 6, paddingVertical: 4 }}
                >
                  <Text style={{ fontFamily: FONTS.semibold, fontSize: 13, color: tokens.danger }}>Remove</Text>
                </Pressable>
              </View>
            ))}

            <Pressable
              testID="receive-add-target-btn"
              accessibilityRole="button"
              onPress={addDestination}
              style={{
                backgroundColor: tokens.surfaceSubtle,
                borderRadius: 12,
                paddingVertical: 13,
                alignItems: 'center',
              }}
            >
              <Text style={{ fontFamily: FONTS.semibold, fontSize: 14, color: tokens.ink }}>+ Add target</Text>
            </Pressable>
          </Card>

          {/* Routing map */}
          <PineCard style={{ gap: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text style={{ fontFamily: FONTS.display, fontSize: 20, color: '#ffffff' }}>Routing map</Text>
              <View
                style={{
                  backgroundColor: tokens.pineTile,
                  borderRadius: 14,
                  paddingHorizontal: 10,
                  paddingVertical: 4,
                }}
              >
                <Text style={{ fontFamily: FONTS.semibold, fontSize: 13, color: tokens.mint }}>
                  {rules?.active ? 'Rule active' : 'Simulation only'}
                </Text>
              </View>
            </View>
            <Text style={{ fontFamily: FONTS.regular, fontSize: 13, color: tokens.inkOnDarkMuted }}>
              {destinations.length === 0
                ? 'No rule is active. This example won’t move money.'
                : 'Previewing how each incoming deposit is routed.'}
            </Text>

            <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingTop: 4 }}>
              <Text style={{ fontFamily: FONTS.semibold, fontSize: 14, color: '#ffffff' }}>Example deposit</Text>
              <Text style={[{ fontFamily: FONTS.semibold, fontSize: 14, color: '#ffffff' }, TABULAR_NUMS]}>
                {formatKobo(testKobo)}
              </Text>
            </View>
            <View style={{ height: 1, backgroundColor: tokens.pineDivider }} />
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <View>
                <Text style={{ fontFamily: FONTS.semibold, fontSize: 14, color: '#ffffff' }}>Retained in account</Text>
                <Text style={[{ fontFamily: FONTS.regular, fontSize: 13, color: tokens.inkOnDarkMuted }, TABULAR_NUMS]}>
                  {destinations.length === 0 ? '100% (no destinations configured)' : `${retainedPct}% retained`}
                </Text>
              </View>
              <Text style={[{ fontFamily: FONTS.semibold, fontSize: 14, color: '#ffffff' }, TABULAR_NUMS]}>
                {formatKobo(retainedKobo)}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ fontFamily: FONTS.semibold, fontSize: 14, color: '#ffffff' }}>Amount routed</Text>
              <Text style={[{ fontFamily: FONTS.semibold, fontSize: 14, color: tokens.mint }, TABULAR_NUMS]}>
                {formatKobo(routedKobo)}
              </Text>
            </View>
          </PineCard>

          {/* Rule simulator */}
          <Card style={{ backgroundColor: tokens.peachSurface, borderColor: tokens.peachBorder, gap: 10 }}>
            <Text style={{ fontFamily: FONTS.semibold, fontSize: 14, color: tokens.peachInk }}>Rule simulator</Text>
            <FieldInput
              label="Test deposit amount (NGN)"
              prefix="₦"
              value={simNaira}
              onChangeText={setSimNaira}
              keyboardType="decimal-pad"
              mono
            />
          </Card>

          {/* 3. Standing authorisation */}
          <Card style={{ gap: 12 }}>
            <Text style={{ fontFamily: FONTS.semibold, fontSize: 16, color: tokens.ink }}>
              3. Standing authorisation
            </Text>
            <Pressable
              testID="receive-consent-checkbox"
              accessibilityRole="checkbox"
              accessibilityLabel="Standing authorisation consent"
              accessibilityState={{ checked: consent }}
              onPress={() => setConsent((v) => !v)}
              style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}
            >
              <View
                style={{
                  width: 20,
                  height: 20,
                  borderRadius: 5,
                  borderWidth: 1.5,
                  borderColor: tokens.teal,
                  backgroundColor: consent ? tokens.pine : 'transparent',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginTop: 2,
                }}
              >
                {consent ? <Text style={{ color: '#ffffff', fontSize: 13 }}>✓</Text> : null}
              </View>
              <Text style={{ flex: 1, fontFamily: FONTS.regular, fontSize: 13, lineHeight: 19, color: tokens.inkMuted }}>
                I authorize Apapo to distribute confirmed deposits according to these rules. I can turn this off at any time.
              </Text>
            </Pressable>

            <FieldInput
              testID="receive-pin-input"
              label="Security PIN to activate"
              value={pin}
              onChangeText={(v) => setPin(v.replace(/\D/g, '').slice(0, 6))}
              placeholder="Enter 4–6 digit PIN"
              keyboardType="number-pad"
              secureTextEntry
              maxLength={6}
              mono
            />

            <AppButton
              testID="receive-save-btn"
              label="Save and activate"
              disabled={destinations.length === 0 || !consent || pin.length < 4}
              loading={saving}
              onPress={handleSaveRules}
            />
          </Card>
        </View>
      ) : tab === 'runs' ? (
        <View style={{ gap: 14 }}>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <AppButton
              testID="receive-scan-btn"
              label="Scan for credits"
              loading={scanning}
              onPress={handleScan}
              style={{ flex: 1 }}
            />
            {simulateSupported ? (
              <AppButton
                testID="receive-simulate-btn"
                variant="secondary"
                label="Simulate credit"
                loading={simulating}
                onPress={() => void handleSimulateCredit(true)}
                style={{ flex: 1 }}
              />
            ) : null}
          </View>

          {runs.length === 0 ? (
            <Card style={{ gap: 6 }}>
              <Text style={{ fontFamily: FONTS.semibold, fontSize: 16, color: tokens.ink }}>No split runs yet</Text>
              <Text style={{ fontFamily: FONTS.regular, fontSize: 13, color: tokens.inkMuted }}>
                Confirmed incoming credits will appear here once detected by your Split-Receive rule.
              </Text>
            </Card>
          ) : (
            runs.map((run) => {
              const hasFailed = run.legs.some((l) => l.state === 'failed')
              return (
                <Card key={run.id} style={{ gap: 10 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <View>
                      <Text style={[{ fontFamily: FONTS.semibold, fontSize: 16, color: tokens.ink }, TABULAR_NUMS]}>
                        {formatKobo(run.amount_kobo)}
                      </Text>
                      <View style={{ gap: 1 }}>
                        <Text style={{ fontFamily: FONTS.regular, fontSize: 13, color: tokens.inkMuted }}>
                          {run.state}
                        </Text>
                        <Text style={{ fontFamily: FONTS.regular, fontSize: 13, color: tokens.inkMuted }}>
                          {timeAgo(run.received_at)}
                        </Text>
                      </View>
                    </View>
                    <Text style={[{ fontFamily: FONTS.regular, fontSize: 13, color: tokens.teal }, TABULAR_NUMS]}>
                      {run.id}
                    </Text>
                  </View>
                  {run.legs.map((leg) => (
                    <View
                      key={leg.id}
                      style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}
                    >
                      <Text style={{ fontFamily: FONTS.regular, fontSize: 13, color: tokens.inkMuted }}>
                        {destLabel(leg.destination)}
                      </Text>
                      <Text style={[{ fontFamily: FONTS.semibold, fontSize: 13, color: tokens.ink }, TABULAR_NUMS]}>
                        {formatKobo(leg.amount_kobo)} ({leg.state})
                      </Text>
                    </View>
                  ))}
                  {hasFailed ? (
                    <AppButton variant="peach" label="Retry failed shares" onPress={() => void handleRetryRun(run.id)} />
                  ) : null}
                </Card>
              )
            })
          )}
        </View>
      ) : (
        /* Ledger Tab */
        <View style={{ gap: 14 }}>
          <PineCard style={{ gap: 8 }}>
            <Text style={{ fontFamily: FONTS.semibold, fontSize: 13, color: tokens.mint }}>
              RECONCILIATION SUMMARY
            </Text>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ fontFamily: FONTS.regular, fontSize: 13, color: tokens.inkOnDarkMuted }}>Credits matched</Text>
              <Text style={[{ fontFamily: FONTS.semibold, fontSize: 14, color: '#ffffff' }, TABULAR_NUMS]}>
                {reconciliation?.totals.credits ?? 0}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ fontFamily: FONTS.regular, fontSize: 13, color: tokens.inkOnDarkMuted }}>Total routed</Text>
              <Text style={[{ fontFamily: FONTS.semibold, fontSize: 14, color: tokens.mint }, TABULAR_NUMS]}>
                {formatKobo(reconciliation?.totals.sent_kobo ?? 0)}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ fontFamily: FONTS.regular, fontSize: 13, color: tokens.inkOnDarkMuted }}>Total retained</Text>
              <Text style={[{ fontFamily: FONTS.semibold, fontSize: 14, color: '#ffffff' }, TABULAR_NUMS]}>
                {formatKobo(reconciliation?.totals.kept_kobo ?? 0)}
              </Text>
            </View>
          </PineCard>

          {(reconciliation?.credits ?? []).length === 0 ? (
            <Card>
              <Text style={{ fontFamily: FONTS.regular, fontSize: 13, color: tokens.inkMuted }}>
                No reconciled credits recorded yet.
              </Text>
            </Card>
          ) : (
            reconciliation?.credits.map((c) => (
              <Card key={c.run_id} style={{ gap: 6 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text style={[{ fontFamily: FONTS.semibold, fontSize: 14, color: tokens.ink }, TABULAR_NUMS]}>
                    {formatKobo(c.amount_kobo)}
                  </Text>
                  <Text style={{ fontFamily: FONTS.semibold, fontSize: 13, color: c.balanced ? tokens.teal : tokens.peachInk }}>
                    {c.balanced ? 'Balanced' : c.run_state}
                  </Text>
                </View>
                <View style={{ gap: 2 }}>
                  <Text style={[{ fontFamily: FONTS.regular, fontSize: 13, color: tokens.inkMuted }, TABULAR_NUMS]}>
                    Sent {formatKobo(c.sent_kobo)}
                  </Text>
                  <Text style={[{ fontFamily: FONTS.regular, fontSize: 13, color: tokens.inkMuted }, TABULAR_NUMS]}>
                    Kept {formatKobo(c.kept_kobo)}  Held {formatKobo(c.held_kobo)}
                  </Text>
                </View>
              </Card>
            ))
          )}
        </View>
      )}

      <ModalSheet visible={bankPickerOpen} title="Choose receiving account" onClose={() => setBankPickerOpen(false)}>
        {accounts.map((a) => (
          <Pressable
            key={a.account_id}
            accessibilityRole="button"
            onPress={() => {
              const nextDests = destinations.filter((d) => d.account_id !== a.account_id)
              if (nextDests.length < destinations.length) {
                setDestinations(nextDests)
                const msg = `Removed ${a.bank_name} from destination targets because it is now the receiving account.`
                setRuleNotice(msg)
                toast.show(msg, 'info')
              }
              setReceivingId(a.account_id)
              setBankPickerOpen(false)
            }}
            style={{
              borderWidth: 1,
              borderColor: receivingId === a.account_id ? tokens.borderSelected : tokens.borderCard,
              backgroundColor: receivingId === a.account_id ? tokens.surfaceSubtle : tokens.surface,
              borderRadius: 12,
              padding: 13,
              flexDirection: 'row',
              justifyContent: 'space-between',
            }}
          >
            <Text style={{ fontFamily: FONTS.semibold, fontSize: 14, color: tokens.ink }}>{a.bank_name}</Text>
            <Text style={[{ fontFamily: FONTS.regular, fontSize: 13, color: tokens.teal }, TABULAR_NUMS]}>
              {a.masked_number}
            </Text>
          </Pressable>
        ))}
      </ModalSheet>

      <ModalSheet
        visible={editingDest !== null}
        title="Edit target share"
        onClose={() => setDestEditorIdx(null)}
      >
        {editingDest && destEditorIdx !== null ? (
          <View style={{ gap: 12 }}>
            {editingDest.beneficiary ? (
              <View style={{ gap: 10 }}>
                <Text style={{ fontFamily: FONTS.semibold, fontSize: 13, color: tokens.ink }}>
                  External beneficiary
                </Text>
                {supportedBanks.length > 0 ? (
                  <View style={{ gap: 6 }}>
                    <Text style={{ fontFamily: FONTS.semibold, fontSize: 13, color: tokens.inkMuted }}>Bank</Text>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                      {supportedBanks.map((b) => {
                        const selected = extBankCode === b.code
                        return (
                          <Pressable
                            key={b.code}
                            testID={`receive-ext-bank-${b.code}`}
                            accessibilityRole="button"
                            accessibilityState={{ selected }}
                            onPress={() => {
                              setExtBankCode(b.code ?? '')
                              setDestEditorError(null)
                            }}
                            style={{
                              borderWidth: 1,
                              borderColor: selected ? tokens.borderSelected : tokens.borderCard,
                              backgroundColor: selected ? tokens.surfaceSubtle : tokens.surface,
                              borderRadius: 12,
                              paddingHorizontal: 10,
                              paddingVertical: 6,
                            }}
                          >
                            <Text style={{ fontFamily: FONTS.semibold, fontSize: 13, color: tokens.ink }}>
                              {b.name}
                            </Text>
                          </Pressable>
                        )
                      })}
                    </View>
                  </View>
                ) : (
                  <FieldInput
                    testID="receive-ext-bank-input"
                    label="Bank code"
                    value={extBankCode}
                    onChangeText={(v) => {
                      setExtBankCode(v.trim().toLowerCase())
                      setDestEditorError(null)
                    }}
                    placeholder="e.g. zenith"
                    mono
                  />
                )}
                <FieldInput
                  testID="receive-ext-account-input"
                  label="Account number (10 digits)"
                  value={extAccountNumber}
                  onChangeText={(v) => {
                    setExtAccountNumber(v.replace(/\D/g, '').slice(0, 10))
                    setDestEditorError(null)
                  }}
                  placeholder="Enter 10 digits"
                  keyboardType="number-pad"
                  maxLength={10}
                  mono
                />
                <FieldInput
                  testID="receive-ext-name-input"
                  label="Account name"
                  value={extAccountName}
                  onChangeText={(v) => {
                    setExtAccountName(v)
                    setDestEditorError(null)
                  }}
                  placeholder="e.g. Reserve Target"
                />
              </View>
            ) : (
              <Text style={{ fontFamily: FONTS.semibold, fontSize: 14, color: tokens.ink }}>
                {destLabel(editingDest)}
              </Text>
            )}

            <View style={{ flexDirection: 'row', gap: 8 }}>
              <AppButton
                testID="receive-dest-mode-percent"
                variant={destMode === 'percent' ? 'pine' : 'secondary'}
                label="Percentage (%)"
                onPress={() => {
                  setDestMode('percent')
                  setDestEditorError(null)
                }}
                style={{ flex: 1 }}
              />
              <AppButton
                testID="receive-dest-mode-fixed"
                variant={destMode === 'fixed' ? 'pine' : 'secondary'}
                label="Fixed (₦)"
                onPress={() => {
                  setDestMode('fixed')
                  setDestEditorError(null)
                }}
                style={{ flex: 1 }}
              />
            </View>
            {destMode === 'percent' ? (
              <FieldInput
                testID="receive-dest-percent-input"
                label="Percentage (1–100)"
                value={percentDraft}
                onChangeText={(v) => {
                  setPercentDraft(v.replace(/\D/g, '').slice(0, 3))
                  setDestEditorError(null)
                }}
                keyboardType="number-pad"
                mono
              />
            ) : (
              <FieldInput
                testID="receive-dest-fixed-input"
                label="Fixed amount (NGN)"
                prefix="₦"
                value={fixedDraft}
                onChangeText={(v) => {
                  setFixedDraft(v)
                  setDestEditorError(null)
                }}
                keyboardType="number-pad"
                mono
              />
            )}
            {destEditorError ? (
              <AlertBanner testID="receive-dest-error" title="Check target details" body={destEditorError} />
            ) : null}
            <AppButton testID="receive-dest-done-btn" label="Done" onPress={handleSaveDestEdit} />
          </View>
        ) : null}
      </ModalSheet>
    </ScrollView>
  )
}
