import { useBalancePrivacy } from '../../context/useBalancePrivacy'
import { formatKobo } from '../../lib/money'
import type { SpendingStats, TimeRange } from '../../lib/spendingStats'

const PERIOD_COPY: Record<TimeRange, string> = {
  '7d': 'in the last 7 days',
  '30d': 'in the last 30 days',
  all: 'across all time',
}

export function KpiCards({ stats, timeRange = '30d' }: { stats: SpendingStats; timeRange?: TimeRange }) {
  const { hideBalance } = useBalancePrivacy()
  const {
    totalInflowKobo,
    totalOutflowKobo,
    incomingCount,
    outgoingCount,
    netCashflowKobo,
    savingsRate,
    runwayDays,
    dailyBurnKobo,
    totalBalanceKobo,
  } = stats
  const period = PERIOD_COPY[timeRange]

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:gap-4">
      {/* Money in (Dark Pine) */}
      <div className="rounded-[18px] border border-[#25554e] bg-[#042f2e] p-5 text-white space-y-2">
        <div className="flex items-center justify-between">
          <span className="type-support text-[#bdf1db]">Money in</span>
          <span className="size-2 rounded-full bg-[#bdf1db]" />
        </div>
        <p className="type-main-figure text-white">
          {formatKobo(totalInflowKobo, hideBalance)}
        </p>
        <p className="type-support text-[#b8d7ce]">
          From {incomingCount} {incomingCount === 1 ? 'deposit' : 'deposits'} {period}
        </p>
      </div>

      {/* Money out (Peach Surface) */}
      <div className="rounded-[18px] border border-[var(--color-peach-border)] bg-[var(--color-peach-surface)] p-5 text-[var(--color-peach-ink)] space-y-2">
        <div className="flex items-center justify-between">
          <span className="type-support">Money out</span>
          <span className="size-2 rounded-full bg-[#bd6655]" />
        </div>
        <p className="type-main-figure text-[var(--color-ink)]">
          {formatKobo(totalOutflowKobo, hideBalance)}
        </p>
        <p className="type-support">
          From {outgoingCount} {outgoingCount === 1 ? 'payment' : 'payments'} {period}
        </p>
      </div>

      {/* Money saved / Net cash flow (Mint Surface) */}
      <div className="rounded-[18px] border border-[var(--color-map-inset-border)] bg-[var(--color-mint-soft)] p-5 text-[var(--color-ink)] space-y-2">
        <div className="flex items-center justify-between gap-1">
          <span className="type-support text-[var(--color-teal)]">Money saved</span>
          <span className="type-support rounded-full bg-[var(--color-surface)] px-2.5 py-0.5 tabular-nums text-[var(--color-teal)]">
            {savingsRate}%
          </span>
        </div>
        <p className="type-main-figure text-[var(--color-ink)]">
          {netCashflowKobo < 0 ? '-' : ''}
          {formatKobo(Math.abs(netCashflowKobo), hideBalance)}
        </p>
        <p className="type-support text-[var(--color-ink-muted)]">Net cash flow {period}</p>
      </div>

      {/* Daily spending (White Surface) */}
      <div className="rounded-[18px] border border-[var(--color-border-card)] bg-[var(--color-surface)] p-5 text-[var(--color-ink)] space-y-2">
        <div className="flex items-center justify-between gap-1">
          <span className="type-support text-[var(--color-ink-muted)]">
            Daily spending
          </span>
          <span className="type-support tabular-nums text-[var(--color-teal)]">{runwayDays}d runway</span>
        </div>
        <p className="type-main-figure text-[var(--color-ink)]">
          {formatKobo(dailyBurnKobo, hideBalance)}
          <span className="type-support text-[var(--color-ink-muted)]">/day</span>
        </p>
        <p className="type-support tabular-nums text-[var(--color-ink-muted)]">
          Balance: {formatKobo(totalBalanceKobo, hideBalance)}
        </p>
      </div>
    </div>
  )
}
