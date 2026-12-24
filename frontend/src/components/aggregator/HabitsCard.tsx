import { formatKobo } from '../../lib/money'
import type { RecurringCharge, WeekendSplit } from '../../lib/spendingStats'
import { Card } from '../ui'

interface Props {
  recurringCharges: RecurringCharge[]
  weekendVsWeekday: WeekendSplit
}

export function HabitsCard({ recurringCharges, weekendVsWeekday }: Props) {
  return (
    <Card className="p-5 space-y-4">
      <div className="flex items-center justify-between border-b border-[var(--color-border-card)] pb-2.5">
        <h3 className="text-base font-bold text-[var(--color-ink)]">Spending habits &amp; subscriptions</h3>
        <span className="rounded-full bg-[var(--color-peach-surface)] px-2.5 py-0.5 text-[10px] font-bold text-[var(--color-peach-ink)]">
          Habits
        </span>
      </div>

      <div className="space-y-2">
        <p className="text-xs font-bold text-[var(--color-ink)]">
          Recurring bills &amp; subscriptions ({recurringCharges.length})
        </p>
        {recurringCharges.length === 0 ? (
          <p className="text-xs text-[var(--color-ink-muted)]">No recurring commitments detected yet.</p>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {recurringCharges.map((r) => (
              <div
                key={r.name}
                className="rounded-[12px] border border-[var(--color-border-card)] bg-[var(--color-surface-subtle)] p-3 text-xs space-y-0.5"
              >
                <p className="font-bold text-[var(--color-ink)] truncate">{r.name}</p>
                <p className="font-mono text-[11px] font-semibold text-[var(--color-teal)] tabular-nums">
                  {formatKobo(r.amountKobo)}
                </p>
                <p className="text-[10px] text-[var(--color-ink-muted)]">Monthly recurring</p>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="rounded-[12px] border border-[var(--color-border-card)] bg-[var(--color-surface-muted)] p-3.5 space-y-2 text-xs">
        <div className="flex justify-between items-center font-bold text-[var(--color-ink)]">
          <span>Weekend vs. weekday spending</span>
          <span className="font-mono text-[var(--color-teal)]">{weekendVsWeekday.weekendPercent}% Weekend</span>
        </div>
        <div className="flex h-2.5 overflow-hidden rounded-full bg-[var(--color-surface)]">
          <div style={{ width: `${weekendVsWeekday.weekdayPercent}%` }} className="bg-[#167061]" />
          <div style={{ width: `${weekendVsWeekday.weekendPercent}%` }} className="bg-[#f2b7a3]" />
        </div>
        <div className="flex justify-between font-mono text-[10px] font-semibold text-[var(--color-ink-muted)]">
          <span>
            Weekday: {formatKobo(weekendVsWeekday.weekdayKobo)} ({weekendVsWeekday.weekdayPercent}%)
          </span>
          <span>
            Weekend: {formatKobo(weekendVsWeekday.weekendKobo)} ({weekendVsWeekday.weekendPercent}%)
          </span>
        </div>
      </div>
    </Card>
  )
}
