import { formatKobo } from '../../lib/money'
import type { SpendingStats } from '../../lib/spendingStats'
import { cx } from '../ui/cx'

interface Props {
  dailySeries: SpendingStats['dailySeries']
  dailyBurnKobo: number
}

export function DailyTimeline({ dailySeries, dailyBurnKobo }: Props) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-xs">
        <span className="font-bold text-[var(--color-ink)]">Daily spending (Last 14 days)</span>
        <div className="flex items-center gap-3 text-[11px] font-semibold text-[var(--color-ink-muted)]">
          <span className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm bg-[#167061]" /> Weekday
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm bg-[#f2b7a3]" /> Weekend
          </span>
        </div>
      </div>

      <div className="rounded-[14px] border border-[var(--color-border-card)] bg-[var(--color-surface-subtle)] p-4 pt-8">
        <div className="flex h-44 items-end gap-2 sm:gap-3 pb-2">
          {dailySeries.series.map((item, idx) => {
            const heightPercent = Math.max(8, Math.round((item.amountKobo / dailySeries.maxKobo) * 100))
            const hasSpend = item.amountKobo > 0
            return (
              <div key={idx} className="group relative flex flex-1 flex-col items-center h-full justify-end">
                <div className="pointer-events-none absolute -top-12 z-20 hidden whitespace-nowrap rounded-[8px] border border-[#25554e] bg-[#042f2e] px-2.5 py-1.5 text-[10px] font-bold text-white group-hover:block">
                  <p>
                    {item.label} {item.isWeekend ? '(Weekend)' : ''}
                  </p>
                  <p className="font-mono text-[#bdf1db]">{formatKobo(item.amountKobo)}</p>
                </div>

                <div
                  style={{ height: `${heightPercent}%` }}
                  className={cx(
                    'w-full rounded-t-[6px] transition-all duration-300',
                    hasSpend
                      ? item.isWeekend
                        ? 'bg-[#f2b7a3]'
                        : 'bg-[#167061]'
                      : 'bg-[var(--color-border-card)]',
                  )}
                />
              </div>
            )
          })}
        </div>

        <div className="flex justify-between border-t border-[var(--color-border-card)] pt-2 text-[10px] font-bold text-[var(--color-ink-muted)]">
          <span>{dailySeries.series[0]?.label}</span>
          <span>{dailySeries.series[Math.floor(dailySeries.series.length / 2)]?.label}</span>
          <span>Today</span>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between text-xs text-[var(--color-ink-muted)] gap-2 pt-1">
        <span>
          Peak day outflow: <strong className="font-mono text-[var(--color-ink)]">{formatKobo(dailySeries.maxKobo)}</strong>
        </span>
        <span>
          Average daily velocity: <strong className="font-mono text-[var(--color-ink)]">{formatKobo(dailyBurnKobo)}</strong> / day
        </span>
      </div>
    </div>
  )
}
