import { formatKobo } from '../../lib/money'
import type { MerchantStat } from '../../lib/spendingStats'
import { Card } from '../ui'

export function TopDestinations({ merchantStats }: { merchantStats: MerchantStat[] }) {
  return (
    <Card className="p-5 space-y-3">
      <div className="flex items-center justify-between border-b border-[var(--color-border-card)] pb-2.5">
        <div>
          <h3 className="text-base font-bold text-[var(--color-ink)]">Top spending destinations</h3>
          <p className="text-xs text-[var(--color-ink-muted)]">Ranked payees and merchants</p>
        </div>
        <span className="rounded-full bg-[var(--color-mint-soft)] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[var(--color-teal)]">
          {merchantStats.length} destinations
        </span>
      </div>

      {merchantStats.length === 0 ? (
        <p className="text-xs text-[var(--color-ink-muted)]">No outgoing destinations recorded in this window.</p>
      ) : (
        <div className="divide-y divide-[var(--color-border-card)]">
          {merchantStats.map((m, idx) => (
            <div key={m.merchant} className="flex items-center justify-between py-2.5 text-xs">
              <div className="flex items-center gap-2.5">
                <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-[var(--color-surface-subtle)] font-mono text-[10px] font-bold text-[var(--color-ink)]">
                  {idx + 1}
                </span>
                <div>
                  <p className="font-bold text-[var(--color-ink)]">{m.merchant}</p>
                  <p className="text-[11px] text-[var(--color-ink-muted)]">
                    {m.category} · {m.count} {m.count === 1 ? 'charge' : 'charges'}
                  </p>
                </div>
              </div>

              <div className="text-right">
                <p className="font-mono font-bold tabular-nums text-[var(--color-ink)]">{formatKobo(m.totalKobo)}</p>
                <p className="font-mono text-[10px] text-[var(--color-ink-muted)]">avg {formatKobo(m.avgKobo)}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  )
}
