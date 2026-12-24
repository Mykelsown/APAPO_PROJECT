import { useState } from 'react'
import type { FeedRow } from '../../api/types'
import { useBalancePrivacy } from '../../context/useBalancePrivacy'
import { formatKobo } from '../../lib/money'

interface Props {
  transactions: FeedRow[]
}

export function MoneyMovementCard({ transactions }: Props) {
  const { hideBalance } = useBalancePrivacy()
  const [now] = useState(() => Date.now())

  let inflow = 0
  let outflow = 0
  const weeks = [0, 0, 0, 0]
  const dayMs = 86_400_000

  for (const t of transactions) {
    const abs = Math.abs(t.amount_kobo)
    if (t.direction === 'incoming' || t.amount_kobo > 0) inflow += abs
    else outflow += abs

    if (t.created_at) {
      const ageDays = Math.max(0, Math.floor((now - new Date(t.created_at).getTime()) / dayMs))
      const weekIdx = Math.min(3, Math.floor(ageDays / 7))
      weeks[3 - weekIdx] += abs
    } else {
      weeks[3] += abs
    }
  }

  const maxWeek = Math.max(...weeks, 1)

  return (
    <section
      aria-label="Money movement"
      className="flex flex-col justify-between rounded-[19px] border border-[var(--color-border-card)] bg-[var(--color-surface-subtle)] px-5 py-4 space-y-4"
    >
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-[17px] font-bold text-[var(--color-ink)]">Money movement</h2>
          <p className="text-xs text-[var(--color-ink-muted)]">Inflows and outflows across selected banks</p>
        </div>
        <span className="rounded-full border border-[var(--color-border-card)] bg-[var(--color-surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--color-ink-muted)]">
          Last 30 days
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-[10px] border border-[var(--color-border-card)] bg-[var(--color-surface)] p-3.5">
          <p className="text-xs font-semibold text-[var(--color-ink-muted)]">Money in</p>
          <p className="mt-1 font-mono text-[20px] sm:text-[24px] font-medium tabular-nums text-[var(--color-teal)]">
            +{formatKobo(inflow, hideBalance)}
          </p>
        </div>
        <div className="rounded-[10px] border border-[var(--color-border-card)] bg-[var(--color-surface)] p-3.5">
          <p className="text-xs font-semibold text-[var(--color-ink-muted)]">Money out</p>
          <p className="mt-1 font-mono text-[20px] sm:text-[24px] font-medium tabular-nums text-[var(--color-ink)]">
            -{formatKobo(outflow, hideBalance)}
          </p>
        </div>
      </div>

      {transactions.length === 0 ? (
        <div className="rounded-[10px] border border-[var(--color-border-card)] bg-[var(--color-surface)] px-4 py-6 text-center text-xs text-[var(--color-ink-muted)]">
          No money movement recorded in this period.
        </div>
      ) : (
        <div className="rounded-[10px] border border-[var(--color-border-card)] bg-[var(--color-surface)] p-4">
          <div className="grid grid-cols-4 gap-3 h-28 items-end">
            {weeks.map((val, i) => {
              const pct = Math.max(10, Math.round((val / maxWeek) * 100))
              return (
                <div key={i} className="flex flex-col items-center justify-end h-full gap-1.5">
                  <div
                    style={{ height: `${pct}%` }}
                    className={`w-full rounded-t-[6px] ${i === 3 ? 'bg-[#66bca0]' : 'bg-[#9ed7c3]'}`}
                    title={formatKobo(val, hideBalance)}
                  />
                  <span className="text-[11px] font-semibold text-[var(--color-ink-muted)]">Week {i + 1}</span>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </section>
  )
}
