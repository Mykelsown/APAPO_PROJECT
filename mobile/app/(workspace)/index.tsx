import { useCallback, useState } from 'react'
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native'
import Svg, { Circle, Path } from 'react-native-svg'
import { useFocusEffect, useRouter } from 'expo-router'
import {
  formatKobo,
  timeAgo,
  toApiError,
  type Account,
  type Dashboard,
  type FeedRow,
  type UnavailableBank,
} from '@apapo/shared'
import { api } from '../../src/api/client.ts'
import { RibbonFlow } from '../../src/components/RibbonFlow.tsx'
import { AlertBanner, AppButton, Card, ModalSheet, PageTitle, PineCard } from '../../src/components/ui.tsx'
import { usePrivacy } from '../../src/context/PrivacyContext.tsx'
import { useTheme } from '../../src/context/ThemeContext.tsx'
import { useToast } from '../../src/context/ToastContext.tsx'
import { FONTS, TABULAR_NUMS } from '../../src/theme/tokens.ts'

interface DashboardData {
  dash: Dashboard
  accounts: Account[]
  unavailable: UnavailableBank[]
}

function EyeToggle({
  hidden,
  onToggle,
  color,
}: {
  hidden: boolean
  onToggle: () => void
  color: string
}) {
  return (
    <Pressable
      testID="toggle-hide-balance-btn"
      accessibilityRole="button"
      accessibilityLabel={hidden ? 'Show balance' : 'Hide balance'}
      onPress={onToggle}
      hitSlop={10}
      style={{
        width: 34,
        height: 34,
        borderRadius: 17,
        backgroundColor: 'rgba(255,255,255,0.08)',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
        {hidden ? (
          <>
            <Path
              d="M3 3L21 21M10.58 10.58A2 2 0 0 0 13.42 13.42M9.88 5.08A9.8 9.8 0 0 1 12 4.85c5.05 0 9.1 4.1 10 7.15a11.3 11.3 0 0 1-3.18 4.62M6.1 6.1A11.3 11.3 0 0 0 2 12c.9 3.05 4.95 7.15 10 7.15 1.76 0 3.4-.46 4.85-1.25"
              stroke={color}
              strokeWidth={1.8}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </>
        ) : (
          <>
            <Path
              d="M2 12C3.15 8.5 7.1 5 12 5s8.85 3.5 10 7c-1.15 3.5-5.1 7-10 7s-8.85-3.5-10-7Z"
              stroke={color}
              strokeWidth={1.8}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <Circle cx={12} cy={12} r={3} stroke={color} strokeWidth={1.8} />
          </>
        )}
      </Svg>
    </Pressable>
  )
}

export default function DashboardScreen() {
  const router = useRouter()
  const { tokens } = useTheme()
  const { hideBalance, toggleHideBalance } = usePrivacy()
  const toast = useToast()

  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [selectedTx, setSelectedTx] = useState<FeedRow | null>(null)

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true)
    else setLoading(true)
    setError(null)
    try {
      const [dash, accts] = await Promise.all([
        api.dashboard.get(),
        api.accounts.listWithStatus(),
      ])
      setData({
        dash,
        accounts: accts.accounts,
        unavailable: accts.unavailable,
      })
    } catch (e) {
      setError(toApiError(e).message)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useFocusEffect(
    useCallback(() => {
      void load()
    }, [load]),
  )

  if (loading && !data) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 }}>
        <ActivityIndicator size="large" color={tokens.teal} />
        <Text style={{ fontFamily: FONTS.medium, fontSize: 13, color: tokens.inkMuted }}>
          Syncing your linked banks…
        </Text>
      </View>
    )
  }

  if (error && !data) {
    return (
      <ScrollView contentContainerStyle={{ padding: 20, gap: 16 }}>
        <PageTitle title="Dashboard" subtitle="Your balances, recent activity, and tools across your linked banks." />
        <AlertBanner title="Could not load dashboard" body={error} />
        <AppButton label="Retry" onPress={() => void load()} />
      </ScrollView>
    )
  }

  const dash = data?.dash
  const bankCards = dash?.bank_cards ?? []
  const accounts = data?.accounts ?? []
  const unavailable = data?.unavailable ?? []
  const feed = dash?.transaction_feed ?? []
  const totalKobo = dash?.total_balance_kobo ?? 0
  const activeBanks = bankCards.filter((b) => !b.unavailable)
  const syncedPct =
    bankCards.length > 0 ? Math.round((activeBanks.length / bankCards.length) * 100) : 100

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: tokens.canvas }}
      contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32, gap: 16 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void load(true)} />}
    >
      <PageTitle
        title="Dashboard"
        subtitle={
          bankCards.length === 1
            ? 'Your workspace now includes one linked bank.'
            : 'Your balances, recent activity, and tools across your linked banks.'
        }
      />

      {unavailable.length > 0 ? (
        <AlertBanner
          testID="dashboard-unavailable-banner"
          title={`${unavailable.length} linked bank${unavailable.length > 1 ? 's are' : ' is'} temporarily unavailable`}
          body="Balances below reflect your last synced banks. Retry sync to refresh."
          actionLabel="Retry sync"
          onAction={() => {
            toast.show('Refreshing bank balances…', 'info')
            void load(true)
          }}
        />
      ) : null}

      {/* 0-bank Empty State */}
      {bankCards.length === 0 ? (
        <View style={{ gap: 14 }}>
          <PineCard style={{ gap: 14 }}>
            <View
              style={{
                alignSelf: 'flex-start',
                backgroundColor: tokens.pineTile,
                borderRadius: 18,
                paddingHorizontal: 10,
                paddingVertical: 4,
              }}
            >
              <Text style={{ fontFamily: FONTS.semibold, fontSize: 13, color: tokens.mint }}>
                GET STARTED
              </Text>
            </View>
            <Text style={{ fontFamily: FONTS.display, fontSize: 28, lineHeight: 31, color: '#ffffff' }}>
              Link your first bank
            </Text>
            <Text style={{ fontFamily: FONTS.regular, fontSize: 14, lineHeight: 20, color: tokens.inkOnDarkMuted }}>
              Connect your Nigerian bank accounts via Open Banking to view unified balances and fund Split-Pay transfers.
            </Text>
            <AppButton
              testID="dashboard-empty-link-bank-btn"
              variant="mint"
              pill
              label="Link a bank  →"
              onPress={() => router.push('/(workspace)/bank-link')}
            />
          </PineCard>

          <Card style={{ gap: 12 }}>
            <Text style={{ fontFamily: FONTS.semibold, fontSize: 16, color: tokens.ink }}>How Apapo works</Text>
            {[
              ['01', 'Link banks', 'Read-only Open Banking consent revocable anytime'],
              ['02', 'Split-Pay', 'Combine balances across multiple banks in one transfer'],
              ['03', 'Split-Receive', 'Automatically route confirmed deposits by rule'],
            ].map(([num, title, desc]) => (
              <View
                key={num}
                style={{
                  flexDirection: 'row',
                  gap: 12,
                  backgroundColor: tokens.surfaceSubtle,
                  borderRadius: 12,
                  padding: 12,
                }}
              >
                <Text style={[{ fontFamily: FONTS.semibold, fontSize: 13, color: tokens.teal }, TABULAR_NUMS]}>
                  {num}
                </Text>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={{ fontFamily: FONTS.semibold, fontSize: 13, color: tokens.ink }}>{title}</Text>
                  <Text style={{ fontFamily: FONTS.regular, fontSize: 13, color: tokens.inkMuted }}>{desc}</Text>
                </View>
              </View>
            ))}
          </Card>
        </View>
      ) : bankCards.length === 1 ? (
        /* 1-Bank State (1052:6175) */
        <View style={{ gap: 14 }}>
          <PineCard style={{ gap: 10 }}>
            <Text
              style={{
                fontFamily: FONTS.semibold,
                fontSize: 13,
                color: tokens.mint,
              }}
            >
              {bankCards[0].bank_name}
            </Text>
            <Text style={{ fontFamily: FONTS.regular, fontSize: 13, color: tokens.inkOnDarkMuted }}>
              Consent active
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <Text
                testID="dashboard-single-balance"
                style={[
                  {
                    fontFamily: FONTS.semibold,
                    fontSize: 32,
                    lineHeight: 41,
                    letterSpacing: -1,
                    color: '#ffffff',
                    flex: 1,
                  },
                  TABULAR_NUMS,
                ]}
              >
                {formatKobo(totalKobo, hideBalance)}
              </Text>
              <EyeToggle hidden={hideBalance} onToggle={toggleHideBalance} color={tokens.mint} />
            </View>
            <View style={{ gap: 2 }}>
              <Text style={{ fontFamily: FONTS.regular, fontSize: 13, color: tokens.inkOnDarkMuted }}>
                Available balance
              </Text>
              <Text style={[{ fontFamily: FONTS.regular, fontSize: 13, color: tokens.inkOnDarkMuted }, TABULAR_NUMS]}>
                Account {accounts[0]?.masked_number ?? '••••'}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 10, paddingTop: 6 }}>
              <AppButton
                variant="peach"
                pill
                label="New Split-Pay  →"
                onPress={() => router.push('/(workspace)/pay')}
                style={{ flex: 1 }}
              />
              <AppButton
                variant="mint"
                pill
                label="+ Link bank"
                onPress={() => router.push('/(workspace)/bank-link')}
                style={{ flex: 1 }}
              />
            </View>
          </PineCard>
        </View>
      ) : (
        /* Multi-Bank Money Map (1052:718) */
        <PineCard style={{ gap: 14 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={{ fontFamily: FONTS.display, fontSize: 20, color: '#ffffff' }}>Money Map</Text>
            <View
              style={{
                backgroundColor: tokens.pineTile,
                borderRadius: 14,
                paddingHorizontal: 10,
                paddingVertical: 4,
              }}
            >
              <Text style={[{ fontFamily: FONTS.semibold, fontSize: 13, color: tokens.mint }, TABULAR_NUMS]}>
                {syncedPct}% synced
              </Text>
            </View>
          </View>

          <View style={{ gap: 4 }}>
            <Text
              style={{
                fontFamily: FONTS.semibold,
                fontSize: 13,


                color: tokens.inkOnDarkMuted,
              }}
            >
              TOTAL COMBINED BALANCE
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <Text
                testID="dashboard-total-balance"
                style={[
                  {
                    fontFamily: FONTS.semibold,
                    fontSize: 32,
                    lineHeight: 38,
                    letterSpacing: -1.15,
                    color: tokens.mint,
                    flex: 1,
                  },
                  TABULAR_NUMS,
                ]}
              >
                {formatKobo(totalKobo, hideBalance)}
              </Text>
              <EyeToggle hidden={hideBalance} onToggle={toggleHideBalance} color={tokens.mint} />
            </View>
            <Text style={{ fontFamily: FONTS.regular, fontSize: 13, color: tokens.inkOnDarkMuted }}>
              Across {activeBanks.length} linked {activeBanks.length === 1 ? 'bank' : 'banks'}
            </Text>
          </View>

          <RibbonFlow
            legs={bankCards.map((b) => ({
              id: b.bank_name,
              share: totalKobo > 0 ? b.balance_kobo / totalKobo : 0,
              active: !b.unavailable && b.balance_kobo > 0,
            }))}
          />

          <View style={{ gap: 10 }}>
            {bankCards.map((b) => {
              const pct = totalKobo > 0 ? Math.round((b.balance_kobo / totalKobo) * 100) : 0
              const initials =
                b.bank_name
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((w) => w[0])
                  .join('')
                  .toUpperCase() || '?'
              return (
                <View
                  key={b.bank_name}
                  style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}
                >
                  <View
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 8,
                      backgroundColor: b.unavailable ? '#1a3b39' : '#245e50',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Text style={{ fontFamily: FONTS.semibold, fontSize: 13, color: b.unavailable ? tokens.peach : tokens.mint }}>
                      {initials}
                    </Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontFamily: FONTS.semibold, fontSize: 14, color: '#ffffff' }}>
                      {b.bank_name}
                    </Text>
                    <Text style={[{ fontFamily: FONTS.regular, fontSize: 13, color: tokens.inkOnDarkMuted }, TABULAR_NUMS]}>
                      {b.unavailable ? 'Temporarily unavailable' : `${pct}% of linked balances`}
                    </Text>
                  </View>
                  <Text
                    style={[
                      { fontFamily: FONTS.semibold, fontSize: 14, color: '#ffffff' },
                      TABULAR_NUMS,
                    ]}
                  >
                    {b.unavailable ? '—' : formatKobo(b.balance_kobo, hideBalance)}
                  </Text>
                </View>
              )
            })}
          </View>

          <AppButton
            testID="dashboard-new-splitpay-btn"
            variant="peach"
            pill
            label="New Split-Pay  →"
            onPress={() => router.push('/(workspace)/pay')}
          />
        </PineCard>
      )}

      {/* Recent Activity */}
      <Card style={{ gap: 10 }}>
        <Text style={{ fontFamily: FONTS.semibold, fontSize: 16, color: tokens.ink }}>Recent activity</Text>
        {feed.length === 0 ? (
          <Text style={{ fontFamily: FONTS.regular, fontSize: 14, lineHeight: 20, color: tokens.inkMuted }}>
            {bankCards.length === 1
              ? `No transactions yet. Activity from ${bankCards[0].bank_name} will appear here.`
              : 'No transactions yet'}
          </Text>
        ) : (
          feed.slice(0, 10).map((row, idx) => {
            const incoming = row.direction === 'incoming'
            return (
              <Pressable
                key={row.id ?? `${row.bank_name}-${idx}`}
                accessibilityRole="button"
                onPress={() => setSelectedTx(row)}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  borderTopWidth: idx === 0 ? 0 : 1,
                  borderTopColor: tokens.borderCard,
                  paddingTop: idx === 0 ? 4 : 10,
                }}
              >
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={{ fontFamily: FONTS.semibold, fontSize: 14, color: tokens.ink }} numberOfLines={1}>
                    {row.counterparty || row.category}
                  </Text>
                  <Text style={{ fontFamily: FONTS.regular, fontSize: 13, color: tokens.inkMuted }}>
                    {row.bank_name}, {row.category}
                  </Text>
                  {row.created_at ? (
                    <Text style={{ fontFamily: FONTS.regular, fontSize: 13, color: tokens.inkMuted }}>
                      {timeAgo(row.created_at)}
                    </Text>
                  ) : null}
                </View>
                <Text
                  style={[
                    {
                      fontFamily: FONTS.semibold,
                      fontSize: 14,
                      color: incoming ? tokens.teal : tokens.ink,
                    },
                    TABULAR_NUMS,
                  ]}
                >
                  {incoming ? '+' : ''}
                  {formatKobo(row.amount_kobo, hideBalance)}
                </Text>
              </Pressable>
            )
          })
        )}
      </Card>

      <ModalSheet
        visible={selectedTx !== null}
        title="Transaction details"
        onClose={() => setSelectedTx(null)}
      >
        {selectedTx ? (
          <View style={{ gap: 10 }}>
            <Text style={[{ fontFamily: FONTS.display, fontSize: 20, color: tokens.ink }, TABULAR_NUMS]}>
              {formatKobo(selectedTx.amount_kobo, hideBalance)}
            </Text>
            <Text style={{ fontFamily: FONTS.semibold, fontSize: 14, color: tokens.ink }}>
              {selectedTx.counterparty || selectedTx.category}
            </Text>
            <View style={{ gap: 4 }}>
              <Text style={{ fontFamily: FONTS.regular, fontSize: 13, color: tokens.inkMuted }}>
                Bank: {selectedTx.bank_name}
              </Text>
              <Text style={{ fontFamily: FONTS.regular, fontSize: 13, color: tokens.inkMuted }}>
                Category: {selectedTx.category}
              </Text>
              <Text style={{ fontFamily: FONTS.regular, fontSize: 13, color: tokens.inkMuted }}>
                Verification: {selectedTx.verification}
              </Text>
            </View>
          </View>
        ) : null}
      </ModalSheet>
    </ScrollView>
  )
}
