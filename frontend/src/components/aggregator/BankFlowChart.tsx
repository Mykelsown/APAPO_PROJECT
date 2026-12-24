import { formatKobo } from '../../lib/money'
import type { BankFlowStat } from '../../lib/spendingStats'
import { cx } from '../ui/cx'

interface Props {
  bankComparisonStats: BankFlowStat[]
  totalInflowKobo: number
  totalOutflowKobo: number
}

export function BankFlowChart({ bankComparisonStats, totalInflowKobo, totalOutflowKobo }: Props) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-xs">
        <span className="font-bold text-[var(--color-ink)]">Inflow vs. outflow by connected bank</span>
        <div className="flex items-center gap-3 text-[11px] font-semibold text-[var(--color-ink-muted)]">
          <span className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm bg-[#167061]" /> Inflow
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm bg-[#f2b7a3]" /> Outflow
          </span>
        </div>
      </div>

      <div className="space-y-3">
        {bankComparisonStats.map((b) => {
          const inflowPct = Math.min(100, Math.round((b.inflowKobo / Math.max(totalInflowKobo, 1)) * 100))
          const outflowPct = Math.min(100, Math.round((b.outflowKobo / Math.max(totalOutflowKobo, 1)) * 100))

          return (
            <div
              key={b.bankName}
              className="rounded-[12px] border border-[var(--color-border-card)] bg-[var(--color-surface-subtle)] p-3.5 space-y-2.5"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[var(--color-ink)] text-sm">{b.bankName}</span>
                <span
                  className={cx(
                    'font-mono text-xs font-bold tabular-nums',
                    b.netKobo >= 0 ? 'text-[var(--color-teal)]' : 'text-[var(--color-danger)]',
                  )}
                >
                  Net: {b.netKobo >= 0 ? '+' : ''}
                  {formatKobo(b.netKobo)}
                </span>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-[var(--color-ink-muted)]">Deposits (Inflow)</span>
                  <span className="font-mono font-bold tabular-nums text-[var(--color-teal)]">
                    +{formatKobo(b.inflowKobo)}
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-[var(--color-surface)] overflow-hidden">
                  <div
                    style={{ width: `${Math.max(b.inflowKobo > 0 ? 5 : 0, inflowPct)}%` }}
                    className="h-full rounded-full bg-[#167061]"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-[var(--color-ink-muted)]">Spending (Outflow)</span>
                  <span className="font-mono font-bold tabular-nums text-[var(--color-ink)]">
                    -{formatKobo(b.outflowKobo)}
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-[var(--color-surface)] overflow-hidden">
                  <div
                    style={{ width: `${Math.max(b.outflowKobo > 0 ? 5 : 0, outflowPct)}%` }}
                    className="h-full rounded-full bg-[#f2b7a3]"
                  />
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
