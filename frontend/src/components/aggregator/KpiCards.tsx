import { useBalancePrivacy } from '../../context/useBalancePrivacy'
import { formatKobo } from '../../lib/money'
import type { SpendingStats } from '../../lib/spendingStats'

export function KpiCards({ stats }: { stats: SpendingStats }) {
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

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:gap-4">
      {/* MONEY IN (Dark Pine) */}
      <div className="rounded-[18px] border border-[#25554e] bg-[#042f2e] p-4 text-white space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-[1.1px] text-[#bdf1db]">Money in</span>
          <span className="size-2 rounded-full bg-[#bdf1db]" />
        </div>
        <p className="font-mono text-lg sm:text-xl font-bold tabular-nums text-white">
          +{formatKobo(totalInflowKobo, hideBalance)}
        </p>
        <p className="text-[11px] text-[#b8d7ce]">{incomingCount} deposits received</p>
      </div>

      {/* MONEY OUT (Peach Surface) */}
      <div className="rounded-[18px] border border-[var(--color-peach-border)] bg-[var(--color-peach-surface)] p-4 text-[var(--color-peach-ink)] space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-[1.1px]">Money out</span>
          <span className="size-2 rounded-full bg-[#bd6655]" />
        </div>
        <p className="font-mono text-lg sm:text-xl font-bold tabular-nums text-[var(--color-ink)]">
          -{formatKobo(totalOutflowKobo, hideBalance)}
        </p>
        <p className="text-[11px]">{outgoingCount} payments made</p>
      </div>

      {/* MONEY SAVED / NET CASH FLOW (Mint Surface) */}
      <div className="rounded-[18px] border border-[var(--color-map-inset-border)] bg-[var(--color-mint-soft)] p-4 text-[var(--color-ink)] space-y-1.5">
        <div className="flex items-center justify-between gap-1">
          <span className="text-[10px] font-bold uppercase tracking-[1.1px] text-[var(--color-teal)]">Money saved</span>
          <span className="rounded-full bg-[var(--color-surface)] px-2 py-0.5 font-mono text-[10px] font-bold text-[var(--color-teal)]">
            {savingsRate}%
          </span>
        </div>
        <p className="font-mono text-lg sm:text-xl font-bold tabular-nums text-[var(--color-ink)]">
          {netCashflowKobo >= 0 ? '+' : ''}
          {formatKobo(netCashflowKobo, hideBalance)}
        </p>
        <p className="text-[11px] text-[var(--color-ink-muted)]">Net cash flow</p>
      </div>

      {/* DAILY SPENDING (White Surface) */}
      <div className="rounded-[18px] border border-[var(--color-border-card)] bg-[var(--color-surface)] p-4 text-[var(--color-ink)] space-y-1.5">
        <div className="flex items-center justify-between gap-1">
          <span className="text-[10px] font-bold uppercase tracking-[1.1px] text-[var(--color-ink-muted)]">
            Daily spending
          </span>
          <span className="font-mono text-[10px] font-bold text-[var(--color-teal)]">{runwayDays}d runway</span>
        </div>
        <p className="font-mono text-lg sm:text-xl font-bold tabular-nums text-[var(--color-ink)]">
          {formatKobo(dailyBurnKobo, hideBalance)}
          <span className="font-sans text-xs font-medium text-[var(--color-ink-muted)]">/day</span>
        </p>
        <p className="text-[11px] text-[var(--color-ink-muted)]">
          Balance: <span className="font-mono">{formatKobo(totalBalanceKobo, hideBalance)}</span>
        </p>
      </div>
    </div>
  )
}
