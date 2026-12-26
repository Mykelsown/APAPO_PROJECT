import type { Shift } from '../../api/types'
import { formatKobo } from '../../lib/money'
import { Card } from '../ui'
import { cx } from '../ui/cx'

export function ShiftsCard({ shifts }: { shifts: Shift[] }) {
  return (
    <Card className="p-5 space-y-4">
      <div className="flex items-center justify-between border-b border-[var(--color-border-card)] pb-3">
        <div>
          <h3 className="type-text text-[var(--color-ink)]">Changes compared with last month</h3>
          <p className="type-support text-[var(--color-ink-muted)]">See which areas of your spending increased or decreased</p>
        </div>
        <span className="type-support rounded-full bg-[var(--color-mint-soft)] px-2.5 py-0.5 text-[var(--color-teal)]">
          Monthly trends
        </span>
      </div>

      <div className="space-y-3">
        {shifts.length === 0 ? (
          <p className="type-support text-[var(--color-ink-muted)]">Not enough history to compare spending yet.</p>
        ) : (
          shifts.map((s) => {
            const isSurge = s.percent_change > 0
            return (
              <div
                key={s.category}
                className="type-support rounded-[12px] border border-[var(--color-border-card)] bg-[var(--color-surface-subtle)] p-3.5 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="type-support text-[var(--color-ink)]">{s.category}</span>
                  <span
                    className={cx(
                      'type-support rounded-full px-2.5 py-0.5 tabular-nums font-medium',
                      isSurge
                        ? 'bg-[var(--color-peach-surface)] text-[var(--color-peach-ink)]'
                        : 'bg-[var(--color-mint-soft)] text-[var(--color-teal)]',
                    )}
                  >
                    {isSurge ? `+${s.percent_change}%` : `${s.percent_change}%`}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[var(--color-ink-muted)]">
                  <span>
                    This month: <strong className="text-[var(--color-ink)] tabular-nums">{formatKobo(s.current_total_kobo)}</strong>
                  </span>
                  <span>
                    Prior month: <strong className="text-[var(--color-ink)] tabular-nums">{formatKobo(s.previous_total_kobo)}</strong>
                  </span>
                </div>

                <div className="type-support flex items-center justify-between gap-2 text-[var(--color-ink-muted)] pt-1 border-t border-[var(--color-border-card)]">
                  <span className="shrink-0">
                    Weekend share: {s.weekend_share_curr}% (was {s.weekend_share_prev}%)
                  </span>
                  <span className="truncate max-w-[55%] text-right" title={s.top_counterparties.join(', ')}>
                    Payees: {s.top_counterparties.join(', ')}
                  </span>
                </div>
              </div>
            )
          })
        )}
      </div>
    </Card>
  )
}
