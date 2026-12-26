import { useCallback, useState } from 'react'
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native'
import { useFocusEffect, useRouter } from 'expo-router'
import {
  formatKobo,
  toApiError,
  type Account,
  type BankLink,
  type SupportedBank,
  type UnavailableBank,
} from '@apapo/shared'
import { api } from '../../src/api/client.ts'
import { AlertBanner, AppButton, Card, ModalSheet, PageTitle, PineCard } from '../../src/components/ui.tsx'
import { useFlow } from '../../src/context/FlowContext.tsx'
import { usePrivacy } from '../../src/context/PrivacyContext.tsx'
import { useTheme } from '../../src/context/ThemeContext.tsx'
import { useToast } from '../../src/context/ToastContext.tsx'
import { FONTS, TABULAR_NUMS } from '../../src/theme/tokens.ts'

interface AccountsData {
  accounts: Account[]
  unavailable: UnavailableBank[]
  links: BankLink[]
  supported: SupportedBank[]
  receivingAccountId: string | null
}

export default function LinkedAccountsScreen() {
  const router = useRouter()
  const { tokens } = useTheme()
  const { hideBalance } = usePrivacy()
  const toast = useToast()
  const { revokedThisSession, addRevokedThisSession, setBankLink } = useFlow()

  const [data, setData] = useState<AccountsData | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [revokingAcct, setRevokingAcct] = useState<Account | null>(null)
  const [revoking, setRevoking] = useState(false)
  const [settingPrimaryId, setSettingPrimaryId] = useState<string | null>(null)

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true)
    else setLoading(true)
    setError(null)
    try {
      const [acctsRes, linksRes, supportedRes, meRes] = await Promise.all([
        api.accounts.listWithStatus(),
        api.banks.linked(),
        api.banks.supported(),
        api.me.get().catch(() => null),
      ])
      setData({
        accounts: acctsRes.accounts,
        unavailable: acctsRes.unavailable,
        links: linksRes.links,
        supported: supportedRes.banks,
        receivingAccountId: meRes?.receiving_account?.account_id ?? null,
      })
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

  async function handleSetPrimary(acct: Account) {
    setSettingPrimaryId(acct.account_id)
    try {
      await api.me.setReceivingAccount(acct.account_id)
      toast.show(`${acct.bank_name} is now your primary receiving account.`, 'success')
      await load()
    } catch (e) {
      toast.show(toApiError(e).message, 'error')
    } finally {
      setSettingPrimaryId(null)
    }
  }

  async function handleConfirmRevoke() {
    if (!revokingAcct) return
    setRevoking(true)
    try {
      await api.banks.revoke(revokingAcct.account_id)
      addRevokedThisSession({ bank_name: revokingAcct.bank_name, masked_number: revokingAcct.masked_number })
      toast.show(`Revoked access to ${revokingAcct.bank_name}.`, 'info')
      setRevokingAcct(null)
      await load()
    } catch (e) {
      toast.show(toApiError(e).message, 'error')
    } finally {
      setRevoking(false)
    }
  }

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
          title="Linked Accounts"
          subtitle="Your connected banks and real-time balances."
        />
        <AlertBanner testID="accounts-load-error" title="Could not load accounts" body={error} />
        <AppButton label="Retry" onPress={() => void load()} />
      </ScrollView>
    )
  }

  const accounts = data?.accounts ?? []
  const unavailable = data?.unavailable ?? []
  const links = data?.links ?? []
  const supported = data?.supported ?? []
  const now = Date.now()
  const linkFor = (bankName: string) => links.find((l) => l.bank_name === bankName)

  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32, gap: 16 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void load(true)} />}
    >
      <PageTitle
        title="Linked Accounts"
        subtitle="Your connected banks and real-time balances."
      />

      {unavailable.length > 0 ? (
        <AlertBanner
          testID="accounts-unavailable-banner"
          title={`${unavailable.length} bank connection${unavailable.length > 1 ? 's' : ''} unavailable`}
          body="Some banks did not respond during the last sync. You can retry sync or re-authorize."
          actionLabel="Retry sync"
          onAction={() => void load(true)}
        />
      ) : null}

      <PineCard style={{ gap: 12 }}>
        <Text style={{ fontFamily: FONTS.semibold, fontSize: 13, color: tokens.mint }}>
          YOUR CONNECTIONS
        </Text>
        <Text style={{ fontFamily: FONTS.display, fontSize: 28, lineHeight: 33, color: '#ffffff' }}>
          {accounts.length} linked {accounts.length === 1 ? 'account' : 'accounts'}
        </Text>
        <Text style={{ fontFamily: FONTS.regular, fontSize: 14, lineHeight: 20, color: tokens.inkOnDarkMuted }}>
          See what you’ve shared and manage access for each bank.
        </Text>
        <AppButton
          testID="accounts-link-bank-btn"
          variant="peach"
          pill
          label="Link bank  +"
          onPress={() => router.push('/(workspace)/bank-link')}
        />
      </PineCard>

      {accounts.map((acct) => {
        const link = linkFor(acct.bank_name)
        const expired = link ? new Date(link.consent_expires_at).getTime() <= now : false
        const isPrimary = data?.receivingAccountId === acct.account_id
        return (
          <Card key={acct.account_id} style={{ gap: 12 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={{ fontFamily: FONTS.semibold, fontSize: 16, color: tokens.ink }}>{acct.bank_name}</Text>
                <Text style={[{ fontFamily: FONTS.regular, fontSize: 13, color: tokens.inkMuted }, TABULAR_NUMS]}>
                  Account {acct.masked_number}
                </Text>
                <Text
                  style={{
                    fontFamily: FONTS.semibold,
                    fontSize: 13,
                    color: expired ? tokens.peachInk : tokens.teal,
                    paddingTop: 4,
                  }}
                >
                  {expired ? 'Consent expired' : 'Consent active'}
                </Text>
              </View>
              <Text style={[{ fontFamily: FONTS.semibold, fontSize: 16, color: tokens.ink }, TABULAR_NUMS]}>
                {formatKobo(acct.balance_kobo, hideBalance)}
              </Text>
            </View>

            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              {isPrimary ? (
                <View
                  style={{
                    backgroundColor: tokens.surfaceSubtle,
                    borderRadius: 14,
                    paddingHorizontal: 10,
                    paddingVertical: 5,
                  }}
                >
                  <Text style={{ fontFamily: FONTS.semibold, fontSize: 13, color: tokens.teal }}>
                    Primary receiving
                  </Text>
                </View>
              ) : (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ disabled: settingPrimaryId === acct.account_id }}
                  disabled={settingPrimaryId === acct.account_id}
                  onPress={() => void handleSetPrimary(acct)}
                >
                  <Text style={{ fontFamily: FONTS.semibold, fontSize: 13, color: tokens.teal }}>
                    {settingPrimaryId === acct.account_id ? 'Updating…' : 'Set as receiving'}
                  </Text>
                </Pressable>
              )}

              <Pressable
                testID={`revoke-btn-${acct.account_id}`}
                accessibilityRole="button"
                onPress={() => setRevokingAcct(acct)}
                style={{ paddingHorizontal: 8, paddingVertical: 4 }}
              >
                <Text style={{ fontFamily: FONTS.semibold, fontSize: 13, color: tokens.danger }}>Revoke</Text>
              </Pressable>
            </View>
          </Card>
        )
      })}

      {unavailable.map((u) => {
        const bankName = supported.find((b) => b.code === u.bank_code)?.name ?? u.bank_code
        return (
          <AlertBanner
            key={u.link_id}
            title={`${bankName} — unavailable`}
            body="Connection needs attention before balances can refresh."
          />
        )
      })}

      {revokedThisSession.map((r) => (
        <Card key={r.bank_name} style={{ gap: 8 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View>
              <Text style={{ fontFamily: FONTS.semibold, fontSize: 16, color: tokens.ink }}>{r.bank_name}</Text>
              <View style={{ gap: 2 }}>
                <Text style={[{ fontFamily: FONTS.regular, fontSize: 13, color: tokens.inkMuted }, TABULAR_NUMS]}>
                  Account {r.masked_number}
                </Text>
                <Text style={{ fontFamily: FONTS.regular, fontSize: 13, color: tokens.inkMuted }}>
                  Consent revoked
                </Text>
              </View>
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setBankLink((prev) => ({ ...prev, selectedBank: r.bank_name }))
                router.push('/(workspace)/bank-link/consent')
              }}
            >
              <Text style={{ fontFamily: FONTS.semibold, fontSize: 13, color: tokens.teal }}>Link again</Text>
            </Pressable>
          </View>
        </Card>
      ))}

      <Card subtle style={{ gap: 4 }}>
        <Text style={{ fontFamily: FONTS.semibold, fontSize: 14, color: tokens.ink }}>You control bank access</Text>
        <Text style={{ fontFamily: FONTS.regular, fontSize: 13, lineHeight: 19, color: tokens.inkMuted }}>
          You can review or revoke Open Banking consent at any time.
        </Text>
      </Card>

      <ModalSheet
        visible={revokingAcct !== null}
        title="Revoke bank access?"
        onClose={() => setRevokingAcct(null)}
      >
        {revokingAcct ? (
          <View style={{ gap: 12 }}>
            <Text style={{ fontFamily: FONTS.regular, fontSize: 14, lineHeight: 20, color: tokens.ink }}>
              Apapo will stop syncing balances and transactions from {revokingAcct.bank_name} ({revokingAcct.masked_number}).
            </Text>
            <AppButton
              testID="confirm-revoke-btn"
              variant="danger"
              label="Revoke access"
              loading={revoking}
              onPress={handleConfirmRevoke}
            />
            <AppButton variant="secondary" label="Cancel" onPress={() => setRevokingAcct(null)} />
          </View>
        ) : null}
      </ModalSheet>
    </ScrollView>
  )
}
