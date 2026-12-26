import { useCallback, useEffect, useMemo, useState } from 'react'
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native'
import Svg, { Circle, Rect } from 'react-native-svg'
import {
  answerHabitQuestion,
  CATEGORY_LABEL,
  computeSpending,
  formatKobo,
  toApiError,
  type FeedRow,
  type Shift,
  type TimeRange,
} from '@apapo/shared'
import { api } from '../../src/api/client.ts'
import { AlertBanner, AppButton, Card, FieldInput, ModalSheet, PageTitle, PineCard } from '../../src/components/ui.tsx'
import { usePrivacy } from '../../src/context/PrivacyContext.tsx'
import { useTheme } from '../../src/context/ThemeContext.tsx'
import { useToast } from '../../src/context/ToastContext.tsx'
import { FONTS, TABULAR_NUMS } from '../../src/theme/tokens.ts'

type ChartTab = 'category' | 'daily' | 'bank'

const QUICK_QUESTIONS = [
  'What is my runway?',
  'What was my highest expense?',
  'What are my recurring bills?',
  'Do I spend more on weekends?',
]

export default function AnalyticsScreen() {
  const { tokens } = useTheme()
  const { hideBalance } = usePrivacy()
  const toast = useToast()

  const [range, setRange] = useState<TimeRange>('30d')
  const [chartTab, setChartTab] = useState<ChartTab>('category')
  const [feed, setFeed] = useState<FeedRow[]>([])
  const [totalBalanceKobo, setTotalBalanceKobo] = useState(0)
  const [accountCount, setAccountCount] = useState(0)
  const [shifts, setShifts] = useState<Shift[]>([])
  const [loading, setLoading] = useState(true)
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [overrideRow, setOverrideRow] = useState<FeedRow | null>(null)
  const [savingCat, setSavingCat] = useState(false)
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [dash, accts, shiftsRes] = await Promise.all([
        api.dashboard.get(),
        api.accounts.list(),
        api.insights.shifts().catch(() => ({ shifts: [] })),
      ])
      setFeed(dash.transaction_feed)
      setTotalBalanceKobo(dash.total_balance_kobo)
      setAccountCount(accts.accounts.length)
      setShifts(shiftsRes.shifts)
      setLoaded(true)
    } catch (e) {
      const msg = toApiError(e).message
      setError(msg)
      toast.show(msg, 'error')
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => {
    void load()
  }, [load])

  const [nowMs] = useState(() => Date.now())
  const stats = useMemo(
    () => computeSpending(feed, range, totalBalanceKobo, nowMs),
    [feed, range, totalBalanceKobo, nowMs],
  )

  async function handleOverrideCategory(categoryLabel: string) {
    if (!overrideRow) return
    const merchant = overrideRow.counterparty || overrideRow.category
    setSavingCat(true)
    try {
      await api.dashboard.overrideCategory({ merchant, category: categoryLabel })
      toast.show(`Updated ${merchant} to ${categoryLabel}.`, 'success')
      setOverrideRow(null)
      await load()
    } catch (e) {
      toast.show(toApiError(e).message, 'error')
    } finally {
      setSavingCat(false)
    }
  }

  function askHabit(qText: string) {
    const trimmed = qText.trim()
    if (!trimmed) return
    setQuestion(trimmed)
    setAnswer(answerHabitQuestion(trimmed, stats, accountCount))
  }

  if (loading && !loaded) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="large" color={tokens.teal} />
      </View>
    )
  }

  if (error && !loaded) {
    return (
      <ScrollView contentContainerStyle={{ padding: 20, gap: 16 }}>
        <PageTitle
          title="Analytics"
          subtitle="Cash flow, spending categories, and multi-bank trends across your linked accounts."
        />
        <AlertBanner testID="analytics-load-error" title="Could not load analytics" body={error} />
        <AppButton label="Retry" onPress={() => void load()} />
      </ScrollView>
    )
  }

  const maxDaily = Math.max(1, stats.dailySeries.maxKobo)
  const catColors = ['#042f2e', '#0f766e', '#38a58c', '#72d5b7', '#f2b7a3', '#64748b']
  const totalCat = Math.max(1, stats.categoryStats.reduce((s, c) => s + c.totalKobo, 0))
  const donutCircumference = 2 * Math.PI * 36
  let donutOffset = 0

  return (
    <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 36, gap: 16 }}>
      <PageTitle
        title="Analytics"
        subtitle="Cash flow, spending categories, and multi-bank trends across your linked accounts."
      />

      {/* Range pills: 7d | 30d | all */}
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {(['7d', '30d', 'all'] as TimeRange[]).map((r) => {
          const active = range === r
          return (
            <Pressable
              key={r}
              testID={`analytics-range-${r}`}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              onPress={() => setRange(r)}
              style={{
                backgroundColor: active ? tokens.pine : tokens.surfaceSubtle,
                borderRadius: 16,
                paddingHorizontal: 14,
                paddingVertical: 7,
              }}
            >
              <Text style={{ fontFamily: FONTS.semibold, fontSize: 13, color: active ? '#ffffff' : tokens.ink }}>
                {r === '7d' ? '7 days' : r === '30d' ? '30 days' : 'All time'}
              </Text>
            </Pressable>
          )
        })}
      </View>

      {/* 4 KPIs */}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {[
          { label: 'MONEY IN', value: formatKobo(stats.totalInflowKobo, hideBalance), accent: tokens.teal },
          { label: 'MONEY OUT', value: formatKobo(stats.totalOutflowKobo, hideBalance), accent: tokens.ink },
          { label: 'MONEY SAVED', value: formatKobo(stats.netCashflowKobo, hideBalance), accent: tokens.teal },
          { label: 'DAILY SPENDING', value: formatKobo(stats.dailyBurnKobo, hideBalance), accent: tokens.ink },
        ].map((kpi) => (
          <Card key={kpi.label} style={{ width: '48%', gap: 4 }}>
            <Text style={{ fontFamily: FONTS.semibold, fontSize: 13, color: tokens.inkMuted }}>
              {kpi.label}
            </Text>
            <Text style={[{ fontFamily: FONTS.semibold, fontSize: 16, color: kpi.accent }, TABULAR_NUMS]}>
              {kpi.value}
            </Text>
          </Card>
        ))}
      </View>

      {/* Tabbed Charts Card */}
      <Card style={{ gap: 14 }}>
        <View style={{ flexDirection: 'row', backgroundColor: tokens.surfaceSubtle, borderRadius: 16, padding: 4, gap: 4 }}>
          {[
            { id: 'category' as ChartTab, label: 'By category' },
            { id: 'daily' as ChartTab, label: 'Daily spending' },
            { id: 'bank' as ChartTab, label: 'By bank' },
          ].map((t) => {
            const active = chartTab === t.id
            return (
              <Pressable
                key={t.id}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                onPress={() => setChartTab(t.id)}
                style={{
                  flex: 1,
                  backgroundColor: active ? tokens.pine : 'transparent',
                  borderRadius: 12,
                  paddingVertical: 7,
                  alignItems: 'center',
                }}
              >
                <Text style={{ fontFamily: FONTS.semibold, fontSize: 13, color: active ? '#ffffff' : tokens.ink }}>
                  {t.label}
                </Text>
              </Pressable>
            )
          })}
        </View>

        {chartTab === 'category' ? (
          stats.categoryStats.length === 0 ? (
            <Text style={{ fontFamily: FONTS.regular, fontSize: 13, color: tokens.inkMuted }}>
              No categorized outflows in this range.
            </Text>
          ) : (
            <View style={{ gap: 12 }}>
              <View style={{ alignItems: 'center' }}>
                <Svg width={104} height={104} viewBox="0 0 100 100">
                  {stats.categoryStats.slice(0, 6).map((cat, idx) => {
                    const seg = (cat.totalKobo / totalCat) * donutCircumference
                    const dashArray = `${seg} ${donutCircumference - seg}`
                    const dashOffset = -donutOffset
                    donutOffset += seg
                    return (
                      <Circle
                        key={cat.category}
                        cx={50}
                        cy={50}
                        r={36}
                        fill="none"
                        stroke={cat.color || catColors[idx % catColors.length]}
                        strokeWidth={14}
                        strokeDasharray={dashArray}
                        strokeDashoffset={dashOffset}
                        transform="rotate(-90 50 50)"
                      />
                    )
                  })}
                </Svg>
              </View>
              {stats.categoryStats.slice(0, 6).map((cat, idx) => (
                <View key={cat.category} style={{ gap: 4 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Text style={{ fontFamily: FONTS.semibold, fontSize: 13, color: tokens.ink }}>{cat.category}</Text>
                    <Text style={[{ fontFamily: FONTS.semibold, fontSize: 13, color: tokens.inkMuted }, TABULAR_NUMS]}>
                      {formatKobo(cat.totalKobo, hideBalance)} ({cat.percent}%)
                    </Text>
                  </View>
                  <View style={{ height: 6, borderRadius: 3, backgroundColor: tokens.surfaceSubtle, overflow: 'hidden' }}>
                    <View
                      style={{
                        width: `${Math.max(4, cat.percent)}%`,
                        height: 6,
                        backgroundColor: cat.color || catColors[idx % catColors.length],
                      }}
                    />
                  </View>
                </View>
              ))}
            </View>
          )
        ) : chartTab === 'daily' ? (
          <View style={{ gap: 8 }}>
            <Svg width="100%" height={110} viewBox="0 0 280 110">
              {stats.dailySeries.series.map((bucket, idx) => {
                const barH = Math.max(4, Math.round((bucket.amountKobo / maxDaily) * 86))
                return (
                  <Rect
                    key={bucket.date}
                    x={idx * 20 + 3}
                    y={98 - barH}
                    width={14}
                    height={barH}
                    rx={3}
                    fill={tokens.teal}
                  />
                )
              })}
            </Svg>
            <Text style={{ fontFamily: FONTS.regular, fontSize: 13, color: tokens.inkMuted }}>
              14-day daily outflow trend ({stats.dailySeries.series.filter((b) => b.count > 0).length} active day(s)).
            </Text>
          </View>
        ) : (
          <View style={{ gap: 10 }}>
            {stats.bankComparisonStats.length === 0 ? (
              <Text style={{ fontFamily: FONTS.regular, fontSize: 13, color: tokens.inkMuted }}>No bank activity yet.</Text>
            ) : (
              stats.bankComparisonStats.map((b) => (
                <View key={b.bankName} style={{ gap: 4 }}>
                  <Text style={{ fontFamily: FONTS.semibold, fontSize: 13, color: tokens.ink }}>{b.bankName}</Text>
                  <View style={{ flexDirection: 'row', gap: 16 }}>
                    <Text style={[{ fontFamily: FONTS.regular, fontSize: 13, color: tokens.inkMuted }, TABULAR_NUMS]}>
                      In {formatKobo(b.inflowKobo, hideBalance)}
                    </Text>
                    <Text style={[{ fontFamily: FONTS.regular, fontSize: 13, color: tokens.inkMuted }, TABULAR_NUMS]}>
                      Out {formatKobo(b.outflowKobo, hideBalance)}
                    </Text>
                  </View>
                </View>
              ))
            )}
          </View>
        )}
      </Card>

      {/* Shifts & Top destinations */}
      {shifts.length > 0 ? (
        <Card style={{ gap: 8 }}>
          <Text style={{ fontFamily: FONTS.semibold, fontSize: 16, color: tokens.ink }}>Category shifts</Text>
          {shifts.slice(0, 3).map((s) => (
            <View key={s.category} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ fontFamily: FONTS.semibold, fontSize: 13, color: tokens.ink }}>{s.category}</Text>
              <Text style={[{ fontFamily: FONTS.semibold, fontSize: 13, color: tokens.teal }, TABULAR_NUMS]}>
                {s.percent_change >= 0 ? '+' : ''}
                {Math.round(s.percent_change)}%
              </Text>
            </View>
          ))}
        </Card>
      ) : null}

      {stats.merchantStats.length > 0 ? (
        <Card style={{ gap: 8 }}>
          <Text style={{ fontFamily: FONTS.semibold, fontSize: 16, color: tokens.ink }}>Top destinations</Text>
          {stats.merchantStats.slice(0, 5).map((m) => (
            <View key={m.merchant} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ fontFamily: FONTS.regular, fontSize: 13, color: tokens.ink }}>
                {m.merchant} ({m.count}x)
              </Text>
              <Text style={[{ fontFamily: FONTS.semibold, fontSize: 13, color: tokens.ink }, TABULAR_NUMS]}>
                {formatKobo(m.totalKobo, hideBalance)}
              </Text>
            </View>
          ))}
        </Card>
      ) : null}

      {/* Habits & recurring */}
      <Card style={{ gap: 8 }}>
        <Text style={{ fontFamily: FONTS.semibold, fontSize: 16, color: tokens.ink }}>Spending habits</Text>
        <View style={{ gap: 2 }}>
          <Text style={{ fontFamily: FONTS.regular, fontSize: 13, color: tokens.inkMuted }}>
            Weekend share: {stats.weekendVsWeekday.weekendPercent}%
          </Text>
          <Text style={{ fontFamily: FONTS.regular, fontSize: 13, color: tokens.inkMuted }}>
            Weekday share: {stats.weekendVsWeekday.weekdayPercent}%
          </Text>
        </View>
        {stats.recurringCharges.map((r) => (
          <View key={r.name} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ fontFamily: FONTS.regular, fontSize: 13, color: tokens.ink }}>
              {r.name} ({r.count} charges)
            </Text>
            <Text style={[{ fontFamily: FONTS.semibold, fontSize: 13, color: tokens.ink }, TABULAR_NUMS]}>
              {formatKobo(r.amountKobo, hideBalance)} total
            </Text>
          </View>
        ))}
      </Card>

      {/* Habits Assistant */}
      <PineCard style={{ gap: 10 }}>
        <Text style={{ fontFamily: FONTS.semibold, fontSize: 16, color: '#ffffff' }}>Habits Assistant</Text>
        <Text style={{ fontFamily: FONTS.regular, fontSize: 13, color: tokens.inkOnDarkMuted }}>
          Ask questions grounded in your real transaction history.
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {QUICK_QUESTIONS.map((q) => (
            <Pressable
              key={q}
              accessibilityRole="button"
              onPress={() => askHabit(q)}
              style={{
                backgroundColor: tokens.pineTile,
                borderRadius: 14,
                paddingHorizontal: 10,
                paddingVertical: 6,
              }}
            >
              <Text style={{ fontFamily: FONTS.semibold, fontSize: 13, color: tokens.mint }}>{q}</Text>
            </Pressable>
          ))}
        </View>
        <FieldInput
          testID="habits-question-input"
          accessibilityLabel="Ask about your spending"
          value={question}
          onChangeText={setQuestion}
          placeholder="Ask about your spending…"
        />
        <AppButton testID="habits-ask-btn" variant="mint" label="Ask assistant" onPress={() => askHabit(question)} />
        {answer ? (
          <View style={{ backgroundColor: tokens.pineCard, borderRadius: 12, padding: 12 }}>
            <Text testID="habits-answer-text" style={{ fontFamily: FONTS.regular, fontSize: 13, lineHeight: 19, color: '#ffffff' }}>
              {answer}
            </Text>
          </View>
        ) : null}
      </PineCard>

      {/* Transaction ledger w/ category override */}
      <Card style={{ gap: 10 }}>
        <Text style={{ fontFamily: FONTS.semibold, fontSize: 16, color: tokens.ink }}>
          Transaction ledger (tap to recategorize)
        </Text>
        {feed.slice(0, 12).map((row, idx) => (
          <Pressable
            key={row.id ?? idx}
            accessibilityRole="button"
            onPress={() => setOverrideRow(row)}
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              borderTopWidth: idx === 0 ? 0 : 1,
              borderTopColor: tokens.borderCard,
              paddingTop: idx === 0 ? 2 : 8,
            }}
          >
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: FONTS.semibold, fontSize: 13, color: tokens.ink }}>
                {row.counterparty || row.category}
              </Text>
              <Text style={{ fontFamily: FONTS.regular, fontSize: 13, color: tokens.teal }}>
                {row.category}
              </Text>
              <Text style={{ fontFamily: FONTS.regular, fontSize: 13, color: tokens.inkMuted }}>
                {row.bank_name}
              </Text>
            </View>
            <Text style={[{ fontFamily: FONTS.semibold, fontSize: 13, color: tokens.ink }, TABULAR_NUMS]}>
              {formatKobo(row.amount_kobo, hideBalance)}
            </Text>
          </Pressable>
        ))}
      </Card>

      <ModalSheet
        visible={overrideRow !== null}
        title="Change category"
        onClose={() => setOverrideRow(null)}
      >
        {Object.values(CATEGORY_LABEL).map((label) => (
          <AppButton
            key={label}
            variant={overrideRow?.category === label ? 'pine' : 'secondary'}
            label={label}
            disabled={savingCat}
            onPress={() => void handleOverrideCategory(label)}
          />
        ))}
      </ModalSheet>
    </ScrollView>
  )
}
