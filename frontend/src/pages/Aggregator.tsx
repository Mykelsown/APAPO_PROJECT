import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api/client'
import type { FeedRow } from '../api/types'
import { AggregatorHeader } from '../components/aggregator/AggregatorHeader'
import { ChartsCard } from '../components/aggregator/ChartsCard'
import { HabitsAssistant } from '../components/aggregator/HabitsAssistant'
import { HabitsCard } from '../components/aggregator/HabitsCard'
import { KpiCards } from '../components/aggregator/KpiCards'
import { ShiftsCard } from '../components/aggregator/ShiftsCard'
import { TopDestinations } from '../components/aggregator/TopDestinations'
import { CategoryOverrideModal } from '../components/dashboard/CategoryOverrideModal'
import { ErrorState } from '../components/ErrorState'
import { Button, Card, Skeleton, useToast } from '../components/ui'
import { useBalancePrivacy } from '../context/useBalancePrivacy'
import { answerHabitQuestion } from '../lib/habitAssistant'
import { formatKobo } from '../lib/money'
import { computeSpending, type TimeRange } from '../lib/spendingStats'
import { timeAgo } from '../lib/time'
import { useAsync } from '../lib/useAsync'

function csvCell(value: string | number): string {
  const s = String(value)
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s
  return `"${safe.replace(/"/g, '""')}"`
}

function AggregatorSkeleton() {
  return (
    <div className="space-y-6 pt-2" aria-busy="true">
      <Skeleton className="h-14 w-64 rounded-[14px]" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-24 rounded-[18px]" />
        ))}
      </div>
      <Skeleton className="h-72 w-full rounded-[19px]" />
    </div>
  )
}

export function Aggregator() {
  const toast = useToast()
  const { hideBalance } = useBalancePrivacy()
  const [timeRange, setTimeRange] = useState<TimeRange>('30d')
  const [nowMs] = useState(() => Date.now())
  const [editingRow, setEditingRow] = useState<FeedRow | null>(null)

  const { data, error, loading, reload } = useAsync(async () => {
    const [dash, accts, shifts] = await Promise.all([
      api.dashboard.get(),
      api.accounts.list(),
      api.insights.shifts().catch(() => ({ shifts: [] })),
    ])
    return { dash, accountCount: accts.accounts.length, shifts: shifts.shifts }
  })

  const feed = data?.dash.transaction_feed
  const totalBalanceKobo = data?.dash.total_balance_kobo ?? 0
  const stats = useMemo(
    () => computeSpending(feed ?? [], timeRange, totalBalanceKobo, nowMs),
    [feed, timeRange, totalBalanceKobo, nowMs],
  )

  function handleExportStatementCSV() {
    if (!feed || feed.length === 0) {
      toast.show('No transaction records available to export.', 'info')
      return
    }

    const headers = ['ID', 'Date', 'Bank', 'Counterparty', 'Direction', 'Category', 'Amount Kobo', 'Amount NGN', 'Status']
    const lines = feed.map((r) =>
      [
        csvCell(r.id ?? ''),
        csvCell(r.created_at ?? ''),
        csvCell(r.bank_name),
        csvCell(r.counterparty ?? ''),
        csvCell(r.direction),
        csvCell(r.category),
        r.amount_kobo,
        csvCell(formatKobo(r.amount_kobo)),
        csvCell(r.verification ?? 'verified'),
      ].join(','),
    )

    const csvContent = [headers.join(','), ...lines].join('\n')
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', `apapo-consolidated-statement-${timeRange}-${new Date().toISOString().slice(0, 10)}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
    toast.show(`Consolidated statement exported (${feed.length} transactions).`, 'success')
  }

  if (loading && !data) return <AggregatorSkeleton />

  if (!data && error) {
    return (
      <div className="mt-4">
        <ErrorState error={error} onRetry={reload} />
      </div>
    )
  }

  // No-data empty state (1042:1779)
  if (data && data.accountCount === 0 && (feed?.length ?? 0) === 0) {
    return (
      <div className="space-y-6">
        <header>
          <h1 className="text-[34px] sm:text-[42px] font-bold leading-tight tracking-[-1.68px] text-[var(--color-ink)]">
            Analytics
          </h1>
          <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
            Cash flow, spending categories, and multi-bank trends across your linked accounts.
          </p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 rounded-[20px] border border-[#25554e] bg-[#042f2e] p-7 text-white flex flex-col justify-between min-h-[280px]">
            <div className="space-y-3">
              <span className="inline-flex rounded-[18px] bg-[#174943] px-3 py-1 text-[10px] font-bold uppercase tracking-[1.2px] text-[#bdf1db]">
                ANALYTICS
              </span>
              <h2 className="text-3xl font-bold leading-tight">No spending data yet</h2>
              <p className="max-w-md text-sm text-[#b8d7ce]">
                Link a bank account to unlock multi-bank cash flow, category breakdowns, and spending insights.
              </p>
            </div>
            <div className="pt-6">
              <Link to="/banks?link=1">
                <Button variant="mint" className="rounded-[24px]">
                  Link a bank →
                </Button>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-[20px] border border-[var(--color-border-card)] bg-[var(--color-surface)] p-6 space-y-4">
            <h2 className="text-lg font-bold text-[var(--color-ink)]">What appears with activity</h2>
            <div className="space-y-2.5">
              {[
                ['01', 'Cash flow KPIs', 'Money in, money out, net saved, and daily burn'],
                ['02', 'Visual charts', 'Categories, 14-day timeline, and bank flows'],
                ['03', 'Habits Assistant', 'Ask questions about your own transaction ledger'],
              ].map(([num, title, desc]) => (
                <div key={num} className="flex items-start gap-3 rounded-[12px] bg-[var(--color-surface-subtle)] p-3.5">
                  <span className="font-mono text-xs font-bold text-[var(--color-teal)]">{num}</span>
                  <div>
                    <p className="text-sm font-bold text-[var(--color-ink)]">{title}</p>
                    <p className="text-xs text-[var(--color-ink-muted)]">{desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 rounded-[18px] border border-[var(--color-border-card)] bg-[var(--color-surface-subtle)] p-5">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[1.2px] text-[var(--color-teal)]">REPORTING STATUS</p>
            <p className="mt-1 text-base font-bold text-[var(--color-ink)]">No transactions to analyze</p>
          </div>
          <span className="w-fit rounded-full border border-[var(--color-border-card)] bg-[var(--color-surface)] px-3 py-1 font-mono text-xs font-semibold text-[var(--color-ink-muted)]">
            0 transactions
          </span>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <AggregatorHeader timeRange={timeRange} onChange={setTimeRange} onExportCSV={handleExportStatementCSV} />
      <KpiCards stats={stats} />
      <ChartsCard stats={stats} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="space-y-5 lg:col-span-7">
          <ShiftsCard shifts={data?.shifts ?? []} />
          <TopDestinations merchantStats={stats.merchantStats} />
          <HabitsCard recurringCharges={stats.recurringCharges} weekendVsWeekday={stats.weekendVsWeekday} />

          {/* Transaction Ledger (1052:2974) */}
          <Card className="p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-[var(--color-border-card)] pb-2.5">
              <div>
                <h3 className="text-base font-bold text-[var(--color-ink)]">Transaction ledger</h3>
                <p className="text-xs text-[var(--color-ink-muted)]">Tap a category badge to override merchant rules</p>
              </div>
              <span className="font-mono text-xs font-semibold text-[var(--color-ink-muted)]">
                {(feed ?? []).length} entries
              </span>
            </div>

            {(feed ?? []).length === 0 ? (
              <p className="text-xs text-[var(--color-ink-muted)]">No transactions recorded yet.</p>
            ) : (
              <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                {(feed ?? []).slice(0, 15).map((row, idx) => {
                  const isIn = row.direction === 'incoming' || row.amount_kobo > 0
                  return (
                    <div
                      key={row.id ?? idx}
                      className="flex items-center justify-between gap-3 rounded-[10px] bg-[var(--color-surface-subtle)] px-3.5 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-bold text-[var(--color-ink)]">{row.counterparty || row.category}</p>
                        <p className="text-[11px] text-[var(--color-ink-muted)]">
                          {row.bank_name}
                          {row.created_at ? ` · ${timeAgo(row.created_at)}` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setEditingRow(row)}
                          className="rounded-full border border-[var(--color-border-card)] bg-[var(--color-surface)] px-2.5 py-0.5 text-[10px] font-semibold text-[var(--color-teal)] hover:border-[var(--color-teal)] cursor-pointer"
                        >
                          {row.category}
                        </button>
                        <span
                          className={`font-mono font-bold tabular-nums ${
                            isIn ? 'text-[var(--color-teal)]' : 'text-[var(--color-ink)]'
                          }`}
                        >
                          {isIn ? '+' : '-'}
                          {formatKobo(Math.abs(row.amount_kobo), hideBalance)}
                        </span>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </Card>

          {stats.highestExpense && (
            <div className="rounded-[18px] border border-[var(--color-map-inset-border)] bg-[var(--color-mint-soft)] p-4 text-xs text-[var(--color-ink)]">
              <p className="text-[10px] font-bold uppercase tracking-[1.1px] text-[var(--color-teal)]">TOP OUTFLOW INSIGHT</p>
              <p className="mt-1 font-semibold">
                Highest single expense: <span className="font-mono font-bold">{formatKobo(stats.highestExpense.amountKobo, hideBalance)}</span> to{' '}
                {stats.highestExpense.counterparty} via {stats.highestExpense.bankName}.
              </p>
            </div>
          )}
        </div>

        <div className="lg:col-span-5">
          <HabitsAssistant answer={(q) => answerHabitQuestion(q, stats, data?.accountCount ?? 0)} />
        </div>
      </div>

      <CategoryOverrideModal
        open={Boolean(editingRow)}
        row={editingRow}
        onClose={() => setEditingRow(null)}
        onSuccess={reload}
      />
    </div>
  )
}
